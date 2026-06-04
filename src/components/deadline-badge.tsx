import { DEADLINE_TYPES } from "@/lib/constants";

export function DeadlineBadge({ type }: { type: string }) {
  const meta = DEADLINE_TYPES.find((t) => t.id === type);
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta?.color ?? "bg-stone-100 text-stone-700"}`}
    >
      {meta?.label ?? type}
    </span>
  );
}
