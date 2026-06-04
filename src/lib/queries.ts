import { getDb } from "./db";
import type { SessionUser } from "./auth";
import { isAdmin, userCanAccessResource } from "./auth";

export function getUpcomingDeadlines(daysAhead = 14) {
  const db = getDb();
  return db
    .prepare(
      `SELECT d.*, c.title as case_title, ct.court_level, ct.label as track_label
       FROM deadlines d
       JOIN cases c ON c.id = d.case_id
       LEFT JOIN court_tracks ct ON ct.id = d.court_track_id
       WHERE d.completed_at IS NULL
         AND date(d.due_at) <= date('now', '+' || ? || ' days')
       ORDER BY d.due_at ASC`,
    )
    .all(daysAhead) as Array<{
    id: string;
    case_id: string;
    court_track_id: string | null;
    type: string;
    title: string;
    due_at: string;
    remind_days_before: number;
    notes: string | null;
    expected_from: string | null;
    case_title: string;
    court_level: string | null;
    track_label: string | null;
  }>;
}

export function getDeadlinesNeedingReminder() {
  const db = getDb();
  return db
    .prepare(
      `SELECT d.*, u.email as admin_email
       FROM deadlines d
       JOIN cases c ON c.id = d.case_id
       JOIN users u ON u.role = 'admin'
       WHERE d.completed_at IS NULL
         AND date(d.due_at) <= date('now', '+' || d.remind_days_before || ' days')
         AND date(d.due_at) >= date('now')
         AND NOT EXISTS (
           SELECT 1 FROM reminder_log rl
           WHERE rl.deadline_id = d.id AND date(rl.sent_at) = date('now')
         )`,
    )
    .all() as Array<{
    id: string;
    title: string;
    due_at: string;
    type: string;
    remind_days_before: number;
    admin_email: string;
  }>;
}

export function getCasesForUser(user: SessionUser) {
  const db = getDb();
  if (isAdmin(user)) {
    return db.prepare(`SELECT * FROM cases ORDER BY created_at DESC`).all() as CaseRow[];
  }
  return db
    .prepare(
      `SELECT DISTINCT c.* FROM cases c
       JOIN access_grants ag ON ag.resource_id = c.id AND ag.resource_type = 'case' AND ag.user_id = ?
       UNION
       SELECT DISTINCT c.* FROM cases c
       JOIN court_tracks ct ON ct.case_id = c.id
       JOIN access_grants ag ON ag.resource_id = ct.id AND ag.resource_type = 'court_track' AND ag.user_id = ?
       ORDER BY created_at DESC`,
    )
    .all(user.id, user.id) as CaseRow[];
}

export type CaseRow = {
  id: string;
  title: string;
  state: string | null;
  description: string | null;
  created_at: string;
};

export function getCaseById(id: string) {
  return getDb().prepare(`SELECT * FROM cases WHERE id = ?`).get(id) as CaseRow | undefined;
}

export function getCourtTracks(caseId: string) {
  return getDb()
    .prepare(`SELECT * FROM court_tracks WHERE case_id = ? ORDER BY created_at`)
    .all(caseId) as Array<{
    id: string;
    case_id: string;
    court_level: string;
    label: string | null;
    docket_number: string | null;
  }>;
}

export function getDocumentsForTrack(trackId: string, user: SessionUser) {
  const docs = getDb()
    .prepare(`SELECT * FROM documents WHERE court_track_id = ? ORDER BY created_at DESC`)
    .all(trackId) as DocumentRow[];

  if (isAdmin(user)) return docs;
  return docs.filter((d) => userCanAccessResource(user, "document", d.id));
}

export type DocumentRow = {
  id: string;
  court_track_id: string;
  title: string;
  motion_status: string | null;
  last_worked_note: string | null;
};

export function getDocumentById(id: string) {
  return getDb().prepare(`SELECT * FROM documents WHERE id = ?`).get(id) as
    | (DocumentRow & { court_track_id: string })
    | undefined;
}

export function getDocumentVersions(documentId: string) {
  return getDb()
    .prepare(
      `SELECT dv.*, u.name as uploader_name
       FROM document_versions dv
       LEFT JOIN users u ON u.id = dv.uploaded_by
       WHERE dv.document_id = ?
       ORDER BY dv.version_number DESC`,
    )
    .all(documentId) as Array<{
    id: string;
    version_number: number;
    file_name: string;
    stored_path: string;
    notes: string | null;
    mistakes: string | null;
    corrections: string | null;
    created_at: string;
    uploader_name: string | null;
  }>;
}

export function getLatestVersion(documentId: string) {
  const versions = getDocumentVersions(documentId);
  return versions[0] ?? null;
}

export function getAllUsers() {
  return getDb()
    .prepare(`SELECT id, email, name, role, created_at FROM users ORDER BY name`)
    .all() as Array<{
    id: string;
    email: string;
    name: string;
    role: string;
    created_at: string;
  }>;
}

export function getAccessGrantsForUser(userId: string) {
  return getDb()
    .prepare(`SELECT * FROM access_grants WHERE user_id = ?`)
    .all(userId) as Array<{
    id: string;
    resource_type: string;
    resource_id: string;
  }>;
}

export function getAllDeadlines() {
  return getDb()
    .prepare(
      `SELECT d.*, c.title as case_title FROM deadlines d
       JOIN cases c ON c.id = d.case_id
       ORDER BY d.due_at ASC`,
    )
    .all();
}
