import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  workspaceId: z.string().min(1),
  name: z.string().trim().min(2).max(60),
  template: z.enum(["nextjs", "node", "python", "static"]).default("nextjs"),
  region: z.enum(["us-east", "eu-west", "ap-southeast"]).default("us-east"),
  cpu: z.number().int().min(1).max(4).default(2),
  memoryMb: z.number().int().min(2048).max(8192).default(4096),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    select: { workspaceId: true },
  });
  const workspaceIds = memberships.map((membership) => membership.workspaceId);
  const environments = await prisma.devEnvironment.findMany({
    where: { workspaceId: { in: workspaceIds } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, template: true, region: true, cpu: true,
      memoryMb: true, status: true, provider: true, createdAt: true,
      workspace: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ environments });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the environment settings and try again." }, { status: 400 });

  const { workspaceId, ...settings } = parsed.data;
  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
  });
  if (!membership || membership.role === "VIEWER") {
    return NextResponse.json({ error: "You do not have permission to create environments in this workspace." }, { status: 403 });
  }

  const environment = await prisma.$transaction(async (tx) => {
    const created = await tx.devEnvironment.create({
      data: { ...settings, workspaceId, ownerId: user.id, provider: "unconfigured", status: "QUEUED" },
      select: {
        id: true, name: true, template: true, region: true, cpu: true,
        memoryMb: true, status: true, provider: true, createdAt: true,
      },
    });
    await tx.activityEvent.create({
      data: {
        workspaceId, actorId: user.id, type: "environment.created",
        summary: `${user.name ?? user.email} created development environment ${created.name}`,
        metadata: { environmentId: created.id, template: created.template },
      },
    });
    return created;
  });

  return NextResponse.json({
    environment,
    message: "Environment configuration saved. Connect a container runner to provision a live coding machine.",
  }, { status: 201 });
}
