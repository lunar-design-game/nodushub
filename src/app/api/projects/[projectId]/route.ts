import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  visibility: z.enum(["PRIVATE", "INTERNAL", "PUBLIC"]).optional(),
}).refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update." });
type RouteContext = { params: Promise<{ projectId: string }> };

async function findProjectForUser(projectId: string, userId: string) {
  return prisma.project.findFirst({
    where: { id: projectId, workspace: { memberships: { some: { userId } } } },
    include: { repository: true, deployments: { orderBy: { createdAt: "desc" }, take: 10 }, workspace: { select: { id: true, name: true } } },
  });
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { projectId } = await context.params;
  const project = await findProjectForUser(projectId, user.id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project });
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid project changes." }, { status: 400 });
  const { projectId } = await context.params;
  const existing = await findProjectForUser(projectId, user.id);
  if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const membership = await prisma.membership.findUnique({ where: { userId_workspaceId: { userId: user.id, workspaceId: existing.workspaceId } } });
  if (!membership || membership.role === "VIEWER") return NextResponse.json({ error: "You cannot edit this project." }, { status: 403 });
  const project = await prisma.project.update({ where: { id: projectId }, data: parsed.data, include: { repository: true, _count: { select: { deployments: true } } } });
  await prisma.activityEvent.create({ data: { workspaceId: existing.workspaceId, actorId: user.id, type: "project.updated", summary: (user.name || user.email) + " updated project " + project.name, metadata: { projectId } } });
  return NextResponse.json({ project });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { projectId } = await context.params;
  const existing = await findProjectForUser(projectId, user.id);
  if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const membership = await prisma.membership.findUnique({ where: { userId_workspaceId: { userId: user.id, workspaceId: existing.workspaceId } } });
  if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) return NextResponse.json({ error: "Only workspace owners and admins can delete projects." }, { status: 403 });
  await prisma.$transaction(async (tx) => {
    await tx.activityEvent.create({ data: { workspaceId: existing.workspaceId, actorId: user.id, type: "project.deleted", summary: (user.name || user.email) + " deleted project " + existing.name } });
    await tx.project.delete({ where: { id: projectId } });
  });
  return NextResponse.json({ success: true });
}