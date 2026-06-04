import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSession, userCanAccessResource } from "@/lib/auth";
import { getDb, getUploadsDir } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const version = getDb()
    .prepare(`SELECT * FROM document_versions WHERE id = ?`)
    .get(id) as
    | { id: string; document_id: string; file_name: string; stored_path: string }
    | undefined;

  if (!version) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    session.role !== "admin" &&
    !userCanAccessResource(session, "document", version.document_id)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const fullPath = path.join(getUploadsDir(), version.stored_path);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${version.file_name}"`,
    },
  });
}
