"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { v4 as uuid } from "uuid";
import {
  createSession,
  destroySession,
  getSession,
  getUserByEmail,
  isAdmin,
  userCanAccessResource,
  verifyPassword,
} from "./auth";
import { getDb, getUploadsDir } from "./db";
import type { CourtLevelId, DeadlineTypeId, UserRoleId } from "./constants";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = getUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "Invalid email or password" };
  }

  await createSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function createCaseAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session)) return { error: "Only administrators can create cases" };

  const title = String(formData.get("title") ?? "").trim();
  const state = String(formData.get("state") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title) return { error: "Case title is required" };

  const id = uuid();
  getDb()
    .prepare(`INSERT INTO cases (id, title, state, description) VALUES (?, ?, ?, ?)`)
    .run(id, title, state || null, description || null);

  revalidatePath("/dashboard");
  revalidatePath("/cases");
  redirect(`/cases/${id}`);
}

export async function addCourtTrackAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session)) return { error: "Only administrators can add court tracks" };

  const caseId = String(formData.get("caseId"));
  const courtLevel = String(formData.get("courtLevel")) as CourtLevelId;
  const label = String(formData.get("label") ?? "").trim();
  const docketNumber = String(formData.get("docketNumber") ?? "").trim();

  const id = uuid();
  getDb()
    .prepare(
      `INSERT INTO court_tracks (id, case_id, court_level, label, docket_number) VALUES (?, ?, ?, ?, ?)`,
    )
    .run(id, caseId, courtLevel, label || null, docketNumber || null);

  revalidatePath(`/cases/${caseId}`);
  return { ok: true };
}

export async function createDeadlineAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session) && session.role !== "family") {
    return { error: "You do not have permission to add deadlines" };
  }

  const caseId = String(formData.get("caseId"));
  const courtTrackId = String(formData.get("courtTrackId") || "") || null;
  const type = String(formData.get("type")) as DeadlineTypeId;
  const title = String(formData.get("title") ?? "").trim();
  const dueAt = String(formData.get("dueAt"));
  const remindDays = Number(formData.get("remindDaysBefore") ?? 2);
  const notes = String(formData.get("notes") ?? "").trim();
  const expectedFrom = String(formData.get("expectedFrom") ?? "").trim();

  if (!title || !dueAt) return { error: "Title and due date are required" };

  const id = uuid();
  getDb()
    .prepare(
      `INSERT INTO deadlines (id, case_id, court_track_id, type, title, due_at, remind_days_before, notes, expected_from)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      caseId,
      courtTrackId,
      type,
      title,
      dueAt,
      remindDays,
      notes || null,
      expectedFrom || null,
    );

  revalidatePath("/dashboard");
  revalidatePath("/deadlines");
  revalidatePath(`/cases/${caseId}`);
  return { ok: true };
}

export async function completeDeadlineAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  getDb()
    .prepare(`UPDATE deadlines SET completed_at = datetime('now') WHERE id = ?`)
    .run(id);
  revalidatePath("/dashboard");
  revalidatePath("/deadlines");
  return { ok: true };
}

export async function createDocumentAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session)) return { error: "Only administrators can add documents" };

  const courtTrackId = String(formData.get("courtTrackId"));
  const title = String(formData.get("title") ?? "").trim();
  const lastWorkedNote = String(formData.get("lastWorkedNote") ?? "").trim();
  if (!title) return { error: "Document title is required" };

  const id = uuid();
  getDb()
    .prepare(
      `INSERT INTO documents (id, court_track_id, title, last_worked_note) VALUES (?, ?, ?, ?)`,
    )
    .run(id, courtTrackId, title, lastWorkedNote || null);

  const track = getDb()
    .prepare(`SELECT case_id FROM court_tracks WHERE id = ?`)
    .get(courtTrackId) as { case_id: string };

  revalidatePath(`/cases/${track.case_id}`);
  redirect(`/documents/${id}`);
}

export async function uploadDocumentVersionAction(formData: FormData) {
  const session = await requireSession();
  const documentId = String(formData.get("documentId"));
  if (!isAdmin(session) && !userCanAccessResource(session, "document", documentId)) {
    return { error: "Access denied" };
  }

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { error: "Choose a file to upload" };

  const notes = String(formData.get("notes") ?? "").trim();
  const mistakes = String(formData.get("mistakes") ?? "").trim();
  const corrections = String(formData.get("corrections") ?? "").trim();
  const motionStatus = String(formData.get("motionStatus") ?? "").trim();
  const lastWorkedNote = String(formData.get("lastWorkedNote") ?? "").trim();

  const db = getDb();
  const maxVersion = db
    .prepare(`SELECT MAX(version_number) as m FROM document_versions WHERE document_id = ?`)
    .get(documentId) as { m: number | null };
  const versionNumber = (maxVersion.m ?? 0) + 1;

  const ext = path.extname(file.name) || ".bin";
  const storedName = `${documentId}-v${versionNumber}-${uuid()}${ext}`;
  const storedPath = path.join(getUploadsDir(), storedName);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(storedPath, buffer);

  const versionId = uuid();
  db.prepare(
    `INSERT INTO document_versions (id, document_id, version_number, file_name, stored_path, notes, mistakes, corrections, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    versionId,
    documentId,
    versionNumber,
    file.name,
    storedName,
    notes || null,
    mistakes || null,
    corrections || null,
    session.id,
  );

  if (motionStatus || lastWorkedNote) {
    db.prepare(
      `UPDATE documents SET motion_status = COALESCE(?, motion_status), last_worked_note = COALESCE(?, last_worked_note) WHERE id = ?`,
    ).run(motionStatus || null, lastWorkedNote || null, documentId);
  }

  const doc = db
    .prepare(
      `SELECT ct.case_id FROM documents d JOIN court_tracks ct ON ct.id = d.court_track_id WHERE d.id = ?`,
    )
    .get(documentId) as { case_id: string };

  revalidatePath(`/documents/${documentId}`);
  revalidatePath(`/cases/${doc.case_id}`);
  return { ok: true, versionNumber };
}

export async function inviteUserAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session)) return { error: "Only administrators can invite users" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const role = String(formData.get("role")) as UserRoleId;
  const password = String(formData.get("password") ?? "changeme");

  if (!email || !name) return { error: "Email and name are required" };
  if (getUserByEmail(email)) return { error: "User already exists" };

  const id = uuid();
  const hash = bcrypt.hashSync(password, 10);
  getDb()
    .prepare(`INSERT INTO users (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)`)
    .run(id, email, hash, name, role);

  revalidatePath("/team");
  return { ok: true };
}

export async function grantAccessAction(formData: FormData) {
  const session = await requireSession();
  if (!isAdmin(session)) return { error: "Only administrators can grant access" };

  const userId = String(formData.get("userId"));
  const resourceType = String(formData.get("resourceType"));
  const resourceId = String(formData.get("resourceId"));

  const id = uuid();
  getDb()
    .prepare(
      `INSERT OR IGNORE INTO access_grants (id, user_id, resource_type, resource_id) VALUES (?, ?, ?, ?)`,
    )
    .run(id, userId, resourceType, resourceId);

  revalidatePath("/team");
  revalidatePath(`/documents/${resourceId}`);
  return { ok: true };
}

export async function updateMotionCheckpointAction(formData: FormData) {
  const session = await requireSession();
  const documentId = String(formData.get("documentId"));
  if (!isAdmin(session) && !userCanAccessResource(session, "document", documentId)) {
    return { error: "Access denied" };
  }

  const motionStatus = String(formData.get("motionStatus") ?? "").trim();
  const lastWorkedNote = String(formData.get("lastWorkedNote") ?? "").trim();

  getDb()
    .prepare(`UPDATE documents SET motion_status = ?, last_worked_note = ? WHERE id = ?`)
    .run(motionStatus, lastWorkedNote, documentId);

  revalidatePath(`/documents/${documentId}`);
  return { ok: true };
}
