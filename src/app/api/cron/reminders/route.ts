import { NextResponse } from "next/server";
import { runTomorrowReminders } from "../../../../../scripts/run-reminders";
import { jsonError } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return jsonError("Unauthorized", 401);
  }

  try {
    const result = await runTomorrowReminders();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/reminders]", err);
    return jsonError("Reminder run failed", 500);
  }
}
