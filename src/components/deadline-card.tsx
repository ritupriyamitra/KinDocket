import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { completeDeadlineAction } from "@/lib/actions";
import { DeadlineBadge } from "./deadline-badge";

export function DeadlineCard({
  deadline,
  showComplete = true,
}: {
  deadline: {
    id: string;
    title: string;
    type: string;
    due_at: string;
    case_title?: string;
    court_level?: string | null;
    track_label?: string | null;
    notes?: string | null;
    expected_from?: string | null;
    remind_days_before?: number;
  };
  showComplete?: boolean;
}) {
  const due = parseISO(deadline.due_at);
  const daysLeft = differenceInCalendarDays(due, new Date());
  const urgent = daysLeft <= (deadline.remind_days_before ?? 2);

  return (
    <article
      className={`brand-card p-4 ${urgent ? "ring-2" : ""}`}
      style={
        urgent
          ? { borderColor: "var(--brand-urgent)", boxShadow: "0 0 0 1px color-mix(in srgb, var(--brand-urgent) 30%, transparent)" }
          : undefined
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <DeadlineBadge type={deadline.type} />
          <h3 className="mt-2 font-semibold" style={{ color: "var(--brand-ink)" }}>
            {deadline.title}
          </h3>
          {deadline.case_title && (
            <p className="text-sm" style={{ color: "var(--brand-muted)" }}>
              {deadline.case_title}
            </p>
          )}
          {(deadline.court_level || deadline.track_label) && (
            <p className="text-sm" style={{ color: "var(--brand-muted)" }}>
              {[deadline.track_label, deadline.court_level].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
            {format(due, "MMM d, yyyy")}
          </p>
          <p
            className="text-sm font-semibold"
            style={{
              color:
                daysLeft < 0
                  ? "#b91c1c"
                  : urgent
                    ? "var(--brand-urgent)"
                    : "var(--brand-sage)",
            }}
          >
            {daysLeft < 0
              ? `${Math.abs(daysLeft)} day(s) overdue`
              : daysLeft === 0
                ? "Due today"
                : `${daysLeft} day(s) left`}
          </p>
        </div>
      </div>
      {deadline.expected_from && (
        <p className="mt-2 text-sm" style={{ color: "var(--brand-muted)" }}>
          Expecting response from: {deadline.expected_from}
        </p>
      )}
      {deadline.notes && (
        <p className="mt-2 text-sm" style={{ color: "var(--brand-muted)" }}>
          {deadline.notes}
        </p>
      )}
      {urgent && daysLeft >= 0 && (
        <p className="brand-alert mt-3 px-3 py-2 text-sm">
          Reminder: {daysLeft === 0 ? "due today" : `${daysLeft} day(s) remaining`} — don&apos;t
          miss this deadline.
        </p>
      )}
      {showComplete && (
        <form action={completeDeadlineAction} className="mt-3">
          <input type="hidden" name="id" value={deadline.id} />
          <button type="submit" className="brand-link text-sm hover:underline">
            Mark complete
          </button>
        </form>
      )}
    </article>
  );
}
