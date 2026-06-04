import { BRAND } from "@/lib/brand";

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8 text-sm" : "h-10 w-10 text-base";
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${box} flex shrink-0 items-center justify-center rounded-xl font-bold text-white shadow-sm`}
        style={{ background: "var(--brand-primary)" }}
        aria-hidden
      >
        K
      </div>
      <div>
        <span className="font-semibold tracking-tight" style={{ color: "var(--brand-ink)" }}>
          {BRAND.name}
        </span>
        {size === "md" && (
          <p className="text-xs leading-snug" style={{ color: "var(--brand-muted)" }}>
            {BRAND.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
