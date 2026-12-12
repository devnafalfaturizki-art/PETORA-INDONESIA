import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";

export async function GET() {
  try {
    getEnv();
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({ status: "ok", database: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Health check failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { status: "degraded", database: "unavailable" },
      { status: 503 },
    );
  }
}
