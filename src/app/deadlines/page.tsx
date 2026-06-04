import { AppShell } from "@/components/app-shell";
import { DeadlineCard } from "@/components/deadline-card";
import { requireSession } from "@/lib/actions";
import { DEADLINE_TYPES } from "@/lib/constants";
import { getAllDeadlines, getCasesForUser, getCourtTracks } from "@/lib/queries";
import { createDeadlineAction } from "@/lib/actions";
import { isAdmin } from "@/lib/auth";

export default async function DeadlinesPage() {
  const user = await requireSession();
  const deadlines = getAllDeadlines() as Array<{
    id: string;
    title: string;
    type: string;
    due_at: string;
    completed_at: string | null;
    case_title: string;
    case_id: string;
    notes: string | null;
    expected_from: string | null;
    remind_days_before: number;
  }>;
  const cases = getCasesForUser(user);
  const canAdd = isAdmin(user) || user.role === "family";

  const open = deadlines.filter((d) => !d.completed_at);
  const done = deadlines.filter((d) => d.completed_at);

  const firstCase = cases[0];
  const tracks = firstCase ? getCourtTracks(firstCase.id) : [];

  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">Deadlines</h1>
      <p className="mt-1 text-stone-600">
        Filing dates, signature cutoffs, hearings, and when you expect a judge or party to respond.
      </p>

      {canAdd && cases.length > 0 && (
        <form
          action={createDeadlineAction}
          className="mt-8 grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:grid-cols-2"
        >
          <h2 className="md:col-span-2 text-lg font-semibold">Add deadline</h2>
          <div>
            <label className="block text-sm font-medium">Case</label>
            <select name="caseId" required className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2">
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Court track (optional)</label>
            <select name="courtTrackId" className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2">
              <option value="">— Any / case-wide —</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label ?? t.court_level}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Type</label>
            <select name="type" required className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2">
              {DEADLINE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Due date</label>
            <input
              name="dueAt"
              type="datetime-local"
              required
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Title</label>
            <input
              name="title"
              required
              placeholder="e.g. Sign and file reply to motion"
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Remind me (days before)</label>
            <input
              name="remindDaysBefore"
              type="number"
              defaultValue={2}
              min={0}
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Expecting response from</label>
            <input
              name="expectedFrom"
              placeholder="Judge, opposing counsel, etc."
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Notes</label>
            <textarea
              name="notes"
              rows={2}
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="btn-primary md:col-span-2"
          >
            Save deadline
          </button>
        </form>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Open</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {open.map((d) => (
            <DeadlineCard key={d.id} deadline={d} />
          ))}
        </div>
      </section>

      {done.length > 0 && (
        <section className="mt-10 opacity-75">
          <h2 className="text-lg font-semibold">Completed</h2>
          <ul className="mt-4 space-y-2 text-sm text-stone-600">
            {done.map((d) => (
              <li key={d.id}>
                {d.title} — {d.case_title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
