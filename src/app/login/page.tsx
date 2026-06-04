import { loginAction } from "@/lib/actions";
import { BRAND } from "@/lib/brand";
import { BrandLogo } from "@/components/brand-logo";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div
      className="flex min-h-full flex-col items-center justify-center px-4 py-12"
      style={{
        background: `linear-gradient(165deg, var(--brand-cream) 0%, var(--brand-teal-light) 55%, var(--brand-cream) 100%)`,
      }}
    >
      <div className="brand-card w-full max-w-md p-8">
        <BrandLogo size="md" />
        <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--brand-muted)" }}>
          {BRAND.subline}
        </p>
        {error === "invalid" && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            Invalid email or password. Try again.
          </p>
        )}
        <form action={loginAction} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
              Email
            </label>
            <input id="email" name="email" type="email" required className="brand-input" placeholder="you@email.com" />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
              Password
            </label>
            <input id="password" name="password" type="password" required className="brand-input" />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            Sign in
          </button>
        </form>
        <p className="mt-6 text-xs" style={{ color: "var(--brand-muted)" }}>
          Set <strong>ADMIN_EMAIL</strong> and <strong>ADMIN_PASSWORD</strong> in Vercel env vars for production login.
        </p>
      </div>
      <p className="mt-8 max-w-md text-center text-xs leading-relaxed" style={{ color: "var(--brand-muted)" }}>
        {BRAND.audience}
      </p>
    </div>
  );
}
