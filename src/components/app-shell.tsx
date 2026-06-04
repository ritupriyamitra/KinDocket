import Link from "next/link";
import { logoutAction } from "@/lib/actions";
import type { SessionUser } from "@/lib/auth";
import { BrandLogo } from "./brand-logo";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/cases", label: "Cases" },
  { href: "/deadlines", label: "Deadlines" },
  { href: "/team", label: "Family & lawyers" },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-full" style={{ background: "var(--brand-cream)", color: "var(--brand-ink)" }}>
      <header
        className="border-b bg-white shadow-sm"
        style={{ borderColor: "var(--brand-border)" }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/dashboard">
            <BrandLogo size="md" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="brand-link !font-medium !no-underline hover:!underline" style={{ color: "var(--brand-muted)" }}>
                <span className="hover:[color:var(--brand-teal)]">{l.label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline" style={{ color: "var(--brand-muted)" }}>
              {user.name} · {user.role}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border px-3 py-1.5 transition hover:bg-[var(--brand-cream)]"
                style={{ borderColor: "var(--brand-border)", color: "var(--brand-muted)" }}
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <nav
          className="flex gap-4 overflow-x-auto border-t px-4 py-2 text-sm md:hidden"
          style={{ borderColor: "var(--brand-border)" }}
        >
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="brand-link whitespace-nowrap">
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
