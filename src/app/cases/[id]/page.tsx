import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import {
  addCourtTrackAction,
  createDocumentAction,
  requireSession,
} from "@/lib/actions";
import { isAdmin } from "@/lib/auth";
import { COURT_LEVELS } from "@/lib/constants";
import {
  getCaseById,
  getCourtTracks,
  getDocumentsForTrack,
} from "@/lib/queries";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireSession();
  const caseRow = getCaseById(id);
  if (!caseRow) notFound();

  const tracks = getCourtTracks(id);
  const admin = isAdmin(user);

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <Link href="/cases" className="brand-link text-sm">
          ← Cases
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{caseRow.title}</h1>
        {caseRow.state && <p className="text-stone-500">{caseRow.state}</p>}
        {caseRow.description && (
          <p className="mt-2 text-stone-600">{caseRow.description}</p>
        )}
      </div>

      {admin && (
        <form
          action={addCourtTrackAction}
          className="mb-8 flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4"
        >
          <input type="hidden" name="caseId" value={id} />
          <div>
            <label className="block text-xs font-medium text-stone-600">Court level</label>
            <select name="courtLevel" className="mt-1 rounded-lg border border-stone-200 px-3 py-2 text-sm">
              {COURT_LEVELS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">Label</label>
            <input name="label" placeholder="Optional name" className="mt-1 rounded-lg border border-stone-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">Docket #</label>
            <input name="docketNumber" className="mt-1 rounded-lg border border-stone-200 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="btn-primary text-sm" style={{ background: "var(--brand-teal)" }}>
            Add court track
          </button>
        </form>
      )}

      {tracks.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-stone-500">
          Add a court track for trial, superior, appellate, or supreme court.
        </p>
      ) : (
        <div className="space-y-8">
          {tracks.map((track) => {
            const docs = getDocumentsForTrack(track.id, user);
            const courtLabel =
              COURT_LEVELS.find((c) => c.id === track.court_level)?.label ?? track.court_level;

            return (
              <section
                key={track.id}
                className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
              >
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">{track.label ?? courtLabel}</h2>
                    <p className="text-sm text-stone-500">
                      {courtLabel}
                      {track.docket_number && ` · Docket ${track.docket_number}`}
                    </p>
                  </div>
                </header>

                {admin && (
                  <form
                    action={createDocumentAction}
                    className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4"
                  >
                    <input type="hidden" name="courtTrackId" value={track.id} />
                    <input
                      name="title"
                      required
                      placeholder="Motion / document title"
                      className="min-w-[200px] flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm"
                    />
                    <input
                      name="lastWorkedNote"
                      placeholder="Where you left off (optional)"
                      className="min-w-[200px] flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="btn-primary text-sm"
                    >
                      Add document
                    </button>
                  </form>
                )}

                <ul className="mt-4 space-y-2">
                  {docs.length === 0 ? (
                    <li className="text-sm text-stone-500">No documents in this track yet.</li>
                  ) : (
                    docs.map((doc) => (
                      <li key={doc.id}>
                        <Link
                          href={`/documents/${doc.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 transition hover:bg-[var(--brand-teal-light)]"
                          style={{ borderColor: "var(--brand-border)" }}
                        >
                          <span className="font-medium">{doc.title}</span>
                          <span className="text-xs text-stone-500">
                            {doc.motion_status ?? "in progress"}
                            {doc.last_worked_note && ` · ${doc.last_worked_note}`}
                          </span>
                        </Link>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
