import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getDb } from "./db";
import type { UserRoleId } from "./constants";

const COOKIE_NAME = "cch_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "dev-secret-change-in-production",
);

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRoleId;
};

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      id: payload.id as string,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as UserRoleId,
    };
  } catch {
    return null;
  }
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash);
}

export function getUserByEmail(email: string) {
  const db = getDb();
  return db
    .prepare("SELECT id, email, password_hash, name, role FROM users WHERE email = ?")
    .get(email) as
    | { id: string; email: string; password_hash: string; name: string; role: UserRoleId }
    | undefined;
}

export function isAdmin(user: SessionUser) {
  return user.role === "admin";
}

export function userCanAccessResource(
  user: SessionUser,
  resourceType: string,
  resourceId: string,
): boolean {
  if (user.role === "admin") return true;

  const db = getDb();
  const direct = db
    .prepare(
      `SELECT 1 FROM access_grants WHERE user_id = ? AND resource_type = ? AND resource_id = ?`,
    )
    .get(user.id, resourceType, resourceId);
  if (direct) return true;

  if (resourceType === "document") {
    const doc = db
      .prepare(
        `SELECT court_track_id FROM documents WHERE id = ?`,
      )
      .get(resourceId) as { court_track_id: string } | undefined;
    if (!doc) return false;
    const trackGrant = db
      .prepare(
        `SELECT 1 FROM access_grants WHERE user_id = ? AND resource_type = 'court_track' AND resource_id = ?`,
      )
      .get(user.id, doc.court_track_id);
    if (trackGrant) return true;

    const track = db
      .prepare(`SELECT case_id FROM court_tracks WHERE id = ?`)
      .get(doc.court_track_id) as { case_id: string } | undefined;
    if (track) {
      const caseGrant = db
        .prepare(
          `SELECT 1 FROM access_grants WHERE user_id = ? AND resource_type = 'case' AND resource_id = ?`,
        )
        .get(user.id, track.case_id);
      if (caseGrant) return true;
    }
  }

  if (resourceType === "court_track") {
    const track = db
      .prepare(`SELECT case_id FROM court_tracks WHERE id = ?`)
      .get(resourceId) as { case_id: string } | undefined;
    if (track) {
      const caseGrant = db
        .prepare(
          `SELECT 1 FROM access_grants WHERE user_id = ? AND resource_type = 'case' AND resource_id = ?`,
        )
        .get(user.id, track.case_id);
      if (caseGrant) return true;
    }
  }

  return false;
}
