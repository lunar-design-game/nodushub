import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptGitHubToken } from "@/lib/github-token";

const schema = z.object({
  path: z.string().min(1).max(500),
  content: z.string().max(1_000_000),
  message: z.string().trim().min(1).max(200),
  sha: z.string().optional(),
});
type Context = { params: Promise<{ environmentId: string }> };

export async function POST(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid file path, file content, and commit message. Files are limited to 1 MB." }, { status: 400 });

  const { environmentId } = await context.params;
  const environment = await prisma.devEnvironment.findFirst({
    where: { id: environmentId, ownerId: user.id, workspace: { memberships: { some: { userId: user.id, role: { not: "VIEWER" } } } } },
    include: { project: { include: { repository: true } } },
  });
  if (!environment) return NextResponse.json({ error: "Codespace not found or you do not have permission to commit." }, { status: 404 });
  const repository = environment.project?.repository;
  if (repository?.provider !== "github" || !repository.cloneUrl) return NextResponse.json({ error: "No GitHub repository is connected." }, { status: 409 });

  const account = await prisma.githubAccount.findUnique({ where: { userId: user.id } });
  if (!account) return NextResponse.json({ error: "Connect your GitHub account before committing." }, { status: 409 });

  const match = repository.cloneUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (!match) return NextResponse.json({ error: "Invalid connected repository URL." }, { status: 400 });
  const [, owner, repo] = match;
  const { path, content, message, sha } = parsed.data;
  if (path.startsWith("/") || path.split("/").some((part) => !part || part === "." || part === "..") || path.includes("\\") || path.includes("\u0000")) {
    return NextResponse.json({ error: "Invalid repository file path." }, { status: 400 });
  }

  try {
    const token = decryptGitHubToken(account);
    const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
    const headers = {
      Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "NodusHub",
      "Content-Type": "application/json",
    };
    const branch = environment.branch || repository.defaultBranch || "main";
    const existingResponse = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers, cache: "no-store" });
    let currentSha = sha;
    if (existingResponse.ok) {
      const existing = await existingResponse.json();
      if (currentSha && existing.sha !== currentSha) return NextResponse.json({ error: "This file changed on GitHub since you opened it. Refresh the file before committing to avoid overwriting someone else's work." }, { status: 409 });
      currentSha = existing.sha;
    } else if (existingResponse.status !== 404) {
      return NextResponse.json({ error: "GitHub could not verify the current file. Check repository permissions and try again." }, { status: existingResponse.status === 403 ? 403 : 502 });
    }
    const writeResponse = await fetch(api, {
      method: "PUT", headers,
      body: JSON.stringify({ message, content: Buffer.from(content, "utf8").toString("base64"), branch, ...(currentSha ? { sha: currentSha } : {}) }),
      cache: "no-store",
    });
    const result = await writeResponse.json();
    if (!writeResponse.ok) {
      const status = writeResponse.status === 404 || writeResponse.status === 409 || writeResponse.status === 422 ? writeResponse.status : 502;
      return NextResponse.json({ error: result.message || "GitHub rejected this commit. Check that the account can write to this repository." }, { status });
    }
    await prisma.activityEvent.create({
      data: { workspaceId: environment.workspaceId, actorId: user.id, type: "repository.file_committed", summary: `${user.name ?? user.email} committed ${path} to ${owner}/${repo}`, metadata: { environmentId, path, branch, commitSha: result.commit?.sha } },
    });
    return NextResponse.json({ success: true, commitSha: result.commit?.sha, contentSha: result.content?.sha, branch, path });
  } catch (error) {
    console.error("GitHub commit failed", error);
    return NextResponse.json({ error: "Could not commit to GitHub. Check the server encryption configuration and try again." }, { status: 502 });
  }
}
