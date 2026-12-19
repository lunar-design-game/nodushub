import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  let database: "connected" | "not_configured" | "unavailable" = "not_configured";

  if (process.env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "connected";
    } catch {
      database = "unavailable";
    }
  }

  const healthy = database !== "unavailable";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "nodushub-web",
      timestamp: new Date().toISOString(),
      dependencies: { database },
    },
    { status: healthy ? 200 : 503 },
  );
}
