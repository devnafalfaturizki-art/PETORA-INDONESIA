import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { isValidCronSecret } from "@/lib/cron-auth";
import { runReminderSweep } from "@/features/notifications/reminders";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.CRON_SECRET;
    if (
      !expectedSecret ||
      expectedSecret.length < 32 ||
      !isValidCronSecret(request.headers.get("authorization"), expectedSecret)
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    getEnv();
    const result = await runReminderSweep();
    await prisma.auditLog.create({
      data: {
        action: "REMINDER_SWEEP_RUN",
        metadata: { source: "scheduler", ...result },
      },
    });

    return NextResponse.json({ status: "ok", ...result }, { status: 200 });
  } catch (error) {
    console.error("Scheduled reminder sweep failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Reminder sweep failed" },
      { status: 500 },
    );
  }
}
