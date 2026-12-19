import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  workspaceId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(["PRIVATE", "INTERNAL", "PUBLIC"]).default("PRIVATE"),
});

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "project";
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: {
      workspace: {
        include: {
          projects: {
            orderBy: { updatedAt: "desc" },
            include: { repository: true, _count: { select: { deployments: true } } },
          },
        },
      },
    },
  });

  return NextResponse.json({
    workspaces: memberships.map(({ role, workspace }) => ({ id: workspace.id, name: workspace.name, slug: workspace.slug, role, projects: workspace.projects })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the project details and try again." }, { status: 400 });

  const { workspaceId, name, description, visibility } = parsed.data;
  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
  });
  if (!membership || membership.role === "VIEWER") {
    return NextResponse.json({ error: "You do not have permission to create projects in this workspace." }, { status: 403 });
  }

  const baseSlug = slugify(name);
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: { workspaceId, creatorId: user.id, name, slug, description, visibility },
    });
    await tx.repository.create({ data: { projectId: created.id } });
    await tx.activityEvent.create({
      data: {
        workspaceId,
        actorId: user.id,
        type: "project.created",
        summary: `${user.name ?? user.email} created project ${name}`,
        metadata: { projectId: created.id, projectSlug: slug },
      },
    });
    return tx.project.findUnique({
      where: { id: created.id },
      include: { repository: true, _count: { select: { deployments: true } } },
    });
  });

  return NextResponse.json({ project }, { status: 201 });
}
