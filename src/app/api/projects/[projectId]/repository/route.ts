import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  cloneUrl: z.string().trim().url().max(500),
  defaultBranch: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9._/-]+$/),
});
type Context = { params: Promise<{ projectId: string }> };

export async function PATCH(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid GitHub repository URL and branch name." }, { status: 400 });

  const { projectId } = await context.params;
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspace: { memberships: { some: { userId: user.id } } } },
    select: { id: true, name: true, workspaceId: true },
  });
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId: project.workspaceId } },
  });
  if (!membership || membership.role === "VIEWER") {
    return NextResponse.json({ error: "You cannot connect a repository to this project." }, { status: 403 });
  }

  let url: URL;
  try { url = new URL(parsed.data.cloneUrl); } catch {
    return NextResponse.json({ error: "Enter a valid GitHub URL." }, { status: 400 });
  }
  if (url.hostname !== "github.com" || url.username || url.password) {
    return NextResponse.json({ error: "Only public github.com repository URLs are supported in this first version." }, { status: 400 });
  }
  const match = url.pathname.match(/^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (!match) return NextResponse.json({ error: "Use a repository URL like https://github.com/owner/repository." }, { status: 400 });

  const cloneUrl = `https://github.com/${match[1]}/${match[2].replace(/\.git$/, "")}.git`;
  const repository = await prisma.repository.upsert({
    where: { projectId },
    create: { projectId, provider: "github", cloneUrl, defaultBranch: parsed.data.defaultBranch },
    update: { provider: "github", cloneUrl, defaultBranch: parsed.data.defaultBranch },
  });
  await prisma.activityEvent.create({
    data: {
      workspaceId: project.workspaceId,
      actorId: user.id,
      type: "repository.connected",
      summary: `${user.name ?? user.email} connected a GitHub repository to ${project.name}`,
      metadata: { projectId, repository: `${match[1]}/${match[2].replace(/\.git$/, "")}` },
    },
  });

  return NextResponse.json({ repository });
}
