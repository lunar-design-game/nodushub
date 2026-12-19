import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptGitHubToken } from "@/lib/github-token";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("nodushub_github_oauth_state")?.value;
  cookieStore.set("nodushub_github_oauth_state", "", { path: "/", maxAge: 0 });
  if (!expectedState || !url.searchParams.get("state") || url.searchParams.get("state") !== expectedState) {
    return NextResponse.redirect(new URL("/projects?github=state_error", request.url));
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/projects?github=denied", request.url));

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) return NextResponse.redirect(new URL("/projects?github=not_configured", request.url));

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
      cache: "no-store",
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) throw new Error("GitHub token exchange failed.");

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "NodusHub" },
      cache: "no-store",
    });
    if (!profileResponse.ok) throw new Error("Could not read GitHub profile.");
    const profile = await profileResponse.json();
    const encrypted = encryptGitHubToken(tokenData.access_token);
    await prisma.githubAccount.upsert({
      where: { userId: user.id },
      create: { userId: user.id, githubUserId: profile.id, login: profile.login, ...encrypted },
      update: { githubUserId: profile.id, login: profile.login, ...encrypted },
    });
    return NextResponse.redirect(new URL("/projects?github=connected", request.url));
  } catch (error) {
    console.error("GitHub OAuth callback failed", error);
    return NextResponse.redirect(new URL("/projects?github=error", request.url));
  }
}
