import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ environmentId: string }> };

function githubPath(value: string) {
  return value.split("/").map((part) => encodeURIComponent(part)).join("/");
}

export async function GET(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { environmentId } = await context.params;
  const environment = await prisma.devEnvironment.findFirst({
    where: {
      id: environmentId,
      ownerId: user.id,
      workspace: { memberships: { some: { userId: user.id } } },
    },
    include: { project: { include: { repository: true } } },
  });
  if (!environment) return NextResponse.json({ error: "Codespace not found." }, { status: 404 });

  const repository = environment.project?.repository;
  if (repository?.provider !== "github" || !repository.cloneUrl) {
    return NextResponse.json({ error: "Connect a GitHub repository to this project first." }, { status: 409 });
  }

  const match = repository.cloneUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (!match) return NextResponse.json({ error: "The connected GitHub repository URL is invalid." }, { status: 400 });
  const [, owner, repo] = match;
  const branch = environment.branch || repository.defaultBranch || "main";
  const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "NodusHub" };

  try {
    const refResponse = await fetch(`${api}/git/ref/heads/${githubPath(branch)}`, { headers, cache: "no-store" });
    if (!refResponse.ok) {
      return NextResponse.json({ error: refResponse.status === 404 ? `Branch "${branch}" was not found in the connected repository.` : "GitHub could not resolve this branch." }, { status: refResponse.status === 404 ? 404 : 502 });
    }
    const refData = await refResponse.json();
    const treeResponse = await fetch(`${api}/git/trees/${refData.object.sha}?recursive=1`, { headers, cache: "no-store" });
    if (!treeResponse.ok) return NextResponse.json({ error: "Could not load the repository file tree from GitHub." }, { status: 502 });
    const treeData = await treeResponse.json();
    if (treeData.truncated) return NextResponse.json({ error: "This repository is too large to list in one request. Directory pagination will be added next." }, { status: 413 });

    const url = new URL(request.url);
    const filePath = url.searchParams.get("path");
    if (!filePath) {
      const files = (treeData.tree || [])
        .filter((item: { type: string; path: string }) => item.type === "blob")
        .map((item: { path: string }) => ({ path: item.path, name: item.path.split("/").pop() }))
        .slice(0, 1000);
      return NextResponse.json({ repository: `${owner}/${repo}`, branch, files, sha: refData.object.sha });
    }

    if (filePath.startsWith("/") || filePath.split("/").some((part) => part === "..") || filePath.length > 500) {
      return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
    }
    const exists = (treeData.tree || []).some((item: { type: string; path: string }) => item.type === "blob" && item.path === filePath);
    if (!exists) return NextResponse.json({ error: "File not found in this branch." }, { status: 404 });

    const contentResponse = await fetch(`${api}/contents/${githubPath(filePath)}?ref=${encodeURIComponent(branch)}`, { headers, cache: "no-store" });
    if (!contentResponse.ok) return NextResponse.json({ error: "Could not load this file from GitHub." }, { status: 502 });
    const contentData = await contentResponse.json();
    if (contentData.encoding !== "base64" || typeof contentData.content !== "string") {
      return NextResponse.json({ error: "This file format cannot be opened in the text editor." }, { status: 415 });
    }
    const content = Buffer.from(contentData.content.replace(/\n/g, ""), "base64").toString("utf8");
    if (content.includes("\u0000")) return NextResponse.json({ error: "Binary files cannot be opened in the text editor." }, { status: 415 });
    return NextResponse.json({ repository: `${owner}/${repo}`, branch, path: filePath, content, sha: contentData.sha });
  } catch (error) {
    console.error("Repository file API failed", error);
    return NextResponse.json({ error: "Could not contact GitHub. Please try again." }, { status: 502 });
  }
}
