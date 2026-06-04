import { NextResponse } from "next/server";
import { getDeadlinesNeedingReminder } from "@/lib/queries";
import { getDb } from "@/lib/db";
import { v4 as uuid } from "uuid";

/**
 * Call daily via Windows Task Scheduler or cron:
 * GET /api/reminders?key=YOUR_CRON_SECRET
 *
 * Wire SMTP later; for now logs reminder payloads.
 */
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key");
  const secret = process.env.CRON_SECRET ?? "dev-cron-secret";
  if (key !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const due = getDeadlinesNeedingReminder();
  const db = getDb();

  for (const d of due) {
    const message = `Reminder: "${d.title}" is due ${d.due_at} (${d.type}). Email would go to ${d.admin_email}`;
    console.log(message);

    db.prepare(`INSERT INTO reminder_log (id, deadline_id, channel) VALUES (?, ?, 'email')`).run(
      uuid(),
      d.id,
    );
  }

  return NextResponse.json({ sent: due.length, items: due.map((d) => d.title) });
}
