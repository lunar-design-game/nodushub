import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const oauthConfigured = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  const encryptionConfigured = Boolean(process.env.GITHUB_TOKEN_ENCRYPTION_KEY);

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { connected: false, oauthConfigured, encryptionConfigured, error: "Sign in to NodusHub first." },
        { status: 401 },
      );
    }

    const account = await prisma.githubAccount.findUnique({
      where: { userId: user.id },
      select: { login: true },
    });

    return NextResponse.json({
      connected: Boolean(account),
      login: account?.login ?? null,
      oauthConfigured,
      encryptionConfigured,
    });
  } catch (error) {
    console.error("GitHub connection status check failed", error);
    return NextResponse.json({
      connected: false,
      oauthConfigured,
      encryptionConfigured,
      error: "Could not check GitHub connection. Check the database and server logs.",
    }, { status: 500 });
  }
}
