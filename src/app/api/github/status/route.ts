import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ connected: false }, { status: 401 });
  const account = await prisma.githubAccount.findUnique({ where: { userId: user.id }, select: { login: true } });
  return NextResponse.json({ connected: Boolean(account), login: account?.login ?? null });
}
