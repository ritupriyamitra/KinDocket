import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/actions";
import { getCasesForUser } from "@/lib/queries";

export default async function CasesPage() {
  const user = await requireSession();
  const cases = getCasesForUser(user);

  return (
    <AppShell user={user}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Cases</h1>
          <p className="mt-1 text-stone-600">
            One divorce matter can span trial, superior, appeal, and supreme courts.
          </p>
        </div>
        {user.role === "admin" && (
          <Link
            href="/cases/new"
            className="btn-primary text-sm"
          >
            New case
          </Link>
        )}
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {cases.map((c) => (
          <li key={c.id}>
            <Link
              href={`/cases/${c.id}`}
              className="brand-card block p-5 transition hover:ring-2 hover:ring-[color-mix(in_srgb,var(--brand-teal)_25%,transparent)]"
            >
              <h2 className="font-semibold">{c.title}</h2>
              {c.state && <p className="text-sm text-stone-500">{c.state}</p>}
              {c.description && (
                <p className="mt-2 line-clamp-2 text-sm text-stone-600">{c.description}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
