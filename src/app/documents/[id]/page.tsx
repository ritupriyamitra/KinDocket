import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import {
  grantAccessAction,
  requireSession,
  updateMotionCheckpointAction,
  uploadDocumentVersionAction,
} from "@/lib/actions";
import { isAdmin, userCanAccessResource } from "@/lib/auth";
import {
  getDocumentById,
  getDocumentVersions,
  getLatestVersion,
  getAllUsers,
} from "@/lib/queries";
import { getDb } from "@/lib/db";
import { format } from "date-fns";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireSession();
  const doc = getDocumentById(id);
  if (!doc) notFound();

  if (!isAdmin(user) && !userCanAccessResource(user, "document", id)) {
    redirect("/cases");
  }

  const versions = getDocumentVersions(id);
  const latest = getLatestVersion(id);
  const track = getDb()
    .prepare(`SELECT * FROM court_tracks WHERE id = ?`)
    .get(doc.court_track_id) as { case_id: string; court_level: string; label: string | null };
  const lawyers = getAllUsers().filter((u) => u.role === "lawyer");

  return (
    <AppShell user={user}>
      <Link href={`/cases/${track.case_id}`} className="brand-link text-sm">
        ← Back to case
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{doc.title}</h1>
      <p className="text-sm text-stone-500">
        Latest version: {latest ? `v${latest.version_number}` : "none yet"}
      </p>

      <section className="mt-6 rounded-xl p-4" style={{ background: "var(--brand-teal-light)", border: "1px solid var(--brand-border)" }}>
        <h2 className="font-semibold" style={{ color: "var(--brand-teal)" }}>Where you left off</h2>
        <p className="mt-1 text-sm text-stone-700">
          Status: <strong>{doc.motion_status ?? "in progress"}</strong>
        </p>
        {doc.last_worked_note && (
          <p className="mt-1 text-sm text-stone-700">{doc.last_worked_note}</p>
        )}
        <form action={updateMotionCheckpointAction} className="mt-4 space-y-2">
          <input type="hidden" name="documentId" value={id} />
          <input
            name="motionStatus"
            defaultValue={doc.motion_status ?? ""}
            placeholder="e.g. Drafting reply, ready for signature"
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
          />
          <textarea
            name="lastWorkedNote"
            defaultValue={doc.last_worked_note ?? ""}
            rows={2}
            placeholder="What to do next when you return"
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="brand-link text-sm hover:underline">
            Update checkpoint
          </button>
        </form>
      </section>

      <form
        action={uploadDocumentVersionAction}
        encType="multipart/form-data"
        className="mt-8 space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Upload new version</h2>
        <input type="hidden" name="documentId" value={id} />
        <input name="file" type="file" required className="block w-full text-sm" />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Version notes</label>
            <textarea name="notes" rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Mistakes in prior version</label>
            <textarea name="mistakes" rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">What you corrected</label>
            <textarea name="corrections" rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
        </div>
        <button type="submit" className="btn-primary text-sm">
          Upload version
        </button>
      </form>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Version history</h2>
        <ul className="mt-4 space-y-4">
          {versions.map((v) => (
            <li key={v.id} className="rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold">Version {v.version_number}</span>
                <span className="text-sm text-stone-500">
                  {format(new Date(v.created_at), "MMM d, yyyy h:mm a")}
                  {v.uploader_name && ` · ${v.uploader_name}`}
                </span>
              </div>
              <p className="mt-1 text-sm">{v.file_name}</p>
              <a
                href={`/api/files/${v.id}`}
                className="brand-link mt-2 inline-block text-sm"
              >
                Download
              </a>
              {v.mistakes && (
                <p className="mt-2 text-sm text-red-800/80">
                  <strong>Mistakes:</strong> {v.mistakes}
                </p>
              )}
              {v.corrections && (
                <p className="mt-1 text-sm text-emerald-800/80">
                  <strong>Corrected:</strong> {v.corrections}
                </p>
              )}
              {v.notes && <p className="mt-1 text-sm text-stone-600">{v.notes}</p>}
            </li>
          ))}
        </ul>
      </section>

      {isAdmin(user) && lawyers.length > 0 && (
        <section className="mt-10 rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="font-semibold">Share with lawyer</h2>
          <p className="mt-1 text-sm text-stone-600">
            Grant access to this document only — they will not see your other motions or courts.
          </p>
          {lawyers.map((lawyer) => (
            <form key={lawyer.id} action={grantAccessAction} className="mt-3 flex items-center gap-3">
              <input type="hidden" name="userId" value={lawyer.id} />
              <input type="hidden" name="resourceType" value="document" />
              <input type="hidden" name="resourceId" value={id} />
              <span className="text-sm">{lawyer.name} ({lawyer.email})</span>
              <button type="submit" className="brand-link text-sm hover:underline">
                Grant access
              </button>
            </form>
          ))}
        </section>
      )}
    </AppShell>
  );
}
