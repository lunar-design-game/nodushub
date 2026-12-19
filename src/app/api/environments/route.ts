import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  projectId: z.string().min(1),
  branch: z.string().trim().min(1).max(120).default("main"),
  name: z.string().trim().min(2).max(60),
  region: z.enum(["us-east", "eu-west", "ap-southeast"]).default("us-east"),
  cpu: z.number().int().min(1).max(4).default(2),
  memoryMb: z.number().int().min(2048).max(8192).default(4096),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const memberships = await prisma.membership.findMany({ where: { userId: user.id }, select: { workspaceId: true } });
    const environments = await prisma.devEnvironment.findMany({
      where: { workspaceId: { in: memberships.map(m => m.workspaceId) } },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, branch: true, region: true, cpu: true, memoryMb: true, status: true, provider: true, createdAt: true,
        workspace: { select: { id: true, name: true } }, project: { select: { id: true, name: true, slug: true } } },
    });
    return NextResponse.json({ environments });
  } catch (error) {
    console.error("GET /api/environments", error);
    return NextResponse.json({ error: "Could not load codespaces. Check the database schema and server logs." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Choose a project and check the codespace settings." }, { status: 400 });
    const { projectId, ...settings } = parsed.data;
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, name: true, workspaceId: true } });
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const membership = await prisma.membership.findUnique({ where: { userId_workspaceId: { userId: user.id, workspaceId: project.workspaceId } } });
    if (!membership || membership.role === "VIEWER") return NextResponse.json({ error: "You do not have permission to create a codespace for this project." }, { status: 403 });
    const environment = await prisma.$transaction(async tx => {
      const created = await tx.devEnvironment.create({
        data: { ...settings, projectId, workspaceId: project.workspaceId, ownerId: user.id, template: "repository", provider: "unconfigured", status: "QUEUED" },
        select: { id: true, name: true, branch: true, region: true, cpu: true, memoryMb: true, status: true, provider: true, createdAt: true },
      });
      await tx.activityEvent.create({ data: { workspaceId: project.workspaceId, actorId: user.id, type: "codespace.created", summary: `${user.name ?? user.email} created a codespace for ${project.name}`, metadata: { environmentId: created.id, projectId, branch: created.branch } } });
      return created;
    });
    return NextResponse.json({ environment, message: "Codespace configuration saved. A compute runner must be connected before this becomes a live machine." }, { status: 201 });
  } catch (error) {
    console.error("POST /api/environments", error);
    return NextResponse.json({ error: "Could not create codespace. Check the server logs." }, { status: 500 });
  }
}
