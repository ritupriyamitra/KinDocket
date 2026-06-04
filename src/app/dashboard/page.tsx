import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { DeadlineCard } from "@/components/deadline-card";
import { requireSession } from "@/lib/actions";
import { getCasesForUser, getUpcomingDeadlines } from "@/lib/queries";

export default async function DashboardPage() {
  const user = await requireSession();
  const deadlines = getUpcomingDeadlines(30);
  const cases = getCasesForUser(user);

  const urgent = deadlines.filter((d) => {
    const due = new Date(d.due_at);
    const days = Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days <= d.remind_days_before;
  });

  return (
    <AppShell user={user}>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1" style={{ color: "var(--brand-muted)" }}>
          Never miss a filing, signature, or hearing — your family can see what matters.
        </p>
      </div>

      {urgent.length > 0 && (
        <section className="brand-alert mb-8 rounded-2xl p-6">
          <h2 className="text-lg font-semibold">Needs attention soon</h2>
          <p className="text-sm opacity-90">
            These are inside your reminder window — e.g. &quot;2 days left to sign the reply.&quot;
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {urgent.map((d) => (
              <DeadlineCard key={d.id} deadline={d} />
            ))}
          </div>
        </section>
      )}

      <section className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">All upcoming deadlines</h2>
          <Link href="/deadlines" className="brand-link text-sm">
            View all
          </Link>
        </div>
        {deadlines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
            No deadlines yet.{" "}
            <Link href="/deadlines" className="brand-link underline">
              Add your first deadline
            </Link>
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {deadlines.slice(0, 6).map((d) => (
              <DeadlineCard key={d.id} deadline={d} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your cases</h2>
          {user.role === "admin" && (
            <Link href="/cases/new" className="brand-link text-sm">
              + New case
            </Link>
          )}
        </div>
        {cases.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
            Create a case to organize trial, superior, appeal, and supreme court documents.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {cases.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/cases/${c.id}`}
                  className="brand-card block p-4 transition hover:ring-2 hover:ring-[color-mix(in_srgb,var(--brand-teal)_25%,transparent)]"
                >
                  <h3 className="font-semibold">{c.title}</h3>
                  {c.state && <p className="text-sm text-stone-500">{c.state}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        <h2 className="font-semibold text-stone-800">Coming soon in this hub</h2>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>Automatic docket sync from trial and appeal courts (API)</li>
          <li>Email reminders on a schedule (wire up SMTP in .env)</li>
          <li>Full lawyer folder sharing without seeing other cases</li>
        </ul>
      </section>
    </AppShell>
  );
}
