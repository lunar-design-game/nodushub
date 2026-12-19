import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

type RouteContext = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { workspaceId } = await context.params;
  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
    include: {
      workspace: {
        include: {
          _count: { select: { memberships: true, projects: true } },
        },
      },
    },
  });

  if (!membership) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  return NextResponse.json({
    workspace: {
      id: membership.workspace.id,
      name: membership.workspace.name,
      slug: membership.workspace.slug,
      role: membership.role,
      memberCount: membership.workspace._count.memberships,
      projectCount: membership.workspace._count.projects,
      createdAt: membership.workspace.createdAt,
    },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Workspace name must be between 2 and 80 characters." }, { status: 400 });

  const { workspaceId } = await context.params;
  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
  });

  if (!membership) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
    return NextResponse.json({ error: "Only workspace owners and admins can change workspace settings." }, { status: 403 });
  }

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { name: parsed.data.name },
    select: { id: true, name: true, slug: true, updatedAt: true },
  });

  await prisma.activityEvent.create({
    data: {
      workspaceId,
      actorId: user.id,
      type: "workspace.updated",
      summary: (user.name || user.email) + " updated workspace settings",
    },
  });

  return NextResponse.json({ workspace });
}
