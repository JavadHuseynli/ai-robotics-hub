import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { verifyAdminToken } from "@/lib/adminAuth";

const FILE = path.join(process.cwd(), "data", "registrations.json");

function readAll() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; }
}

export async function GET(req: NextRequest) {
  if (!verifyAdminToken(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(readAll());
}

export async function DELETE(req: NextRequest) {
  if (!verifyAdminToken(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  const all = readAll();
  const filtered = all.filter((r: { id: string }) => r.id !== id);
  fs.writeFileSync(FILE, JSON.stringify(filtered, null, 2));
  return NextResponse.json({ ok: true });
}
