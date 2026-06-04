import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";

/** Vercel serverless only allows writes under /tmp; local dev uses ./data */
function getDataDir() {
  if (process.env.VERCEL) {
    return path.join("/tmp", "kindocket-data");
  }
  return path.join(process.cwd(), "data");
}

function getDataPaths() {
  const dataDir = getDataDir();
  return {
    dataDir,
    dbPath: path.join(dataDir, "court-case-hub.db"),
    uploadsDir: path.join(dataDir, "uploads"),
  };
}

let db: Database.Database | null = null;

function ensureDirs() {
  const { dataDir, uploadsDir } = getDataPaths();
  for (const dir of [dataDir, uploadsDir]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

export function getUploadsDir() {
  ensureDirs();
  return getDataPaths().uploadsDir;
}

export function getDb() {
  if (db) return db;
  ensureDirs();
  db = new Database(getDataPaths().dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  seedAdmin(db);
  return db;
}

function initSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'family',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      state TEXT,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS court_tracks (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
      court_level TEXT NOT NULL,
      label TEXT,
      docket_number TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      court_track_id TEXT NOT NULL REFERENCES court_tracks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      motion_status TEXT DEFAULT 'in_progress',
      last_worked_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS document_versions (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      stored_path TEXT NOT NULL,
      notes TEXT,
      mistakes TEXT,
      corrections TEXT,
      uploaded_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(document_id, version_number)
    );

    CREATE TABLE IF NOT EXISTS access_grants (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      resource_type TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      can_download INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, resource_type, resource_id)
    );

    CREATE TABLE IF NOT EXISTS deadlines (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
      court_track_id TEXT REFERENCES court_tracks(id) ON DELETE SET NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      due_at TEXT NOT NULL,
      remind_days_before INTEGER NOT NULL DEFAULT 2,
      completed_at TEXT,
      notes TEXT,
      expected_from TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reminder_log (
      id TEXT PRIMARY KEY,
      deadline_id TEXT NOT NULL REFERENCES deadlines(id) ON DELETE CASCADE,
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      channel TEXT NOT NULL DEFAULT 'email'
    );
  `);
}

function seedAdmin(database: Database.Database) {
  const count = database.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number };
  if (count.c > 0) return;

  const id = uuid();
  const email = process.env.ADMIN_EMAIL ?? "admin@local.dev";
  const password = process.env.ADMIN_PASSWORD ?? "changeme";
  const hash = bcrypt.hashSync(password, 10);

  database
    .prepare(
      `INSERT INTO users (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, 'admin')`,
    )
    .run(id, email, hash, "Administrator");
}
