import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

const FILE = path.join(process.cwd(), "data", "meetings.json");

function readAll() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; }
}

export async function GET(req: NextRequest) {
  const group = req.nextUrl.searchParams.get("group");
  const all = readAll();
  const now = new Date().toISOString();
  const filtered = group
    ? all.filter((m: { groupArea: string; datetime: string }) => m.groupArea === group && m.datetime >= now)
    : all;
  filtered.sort((a: { datetime: string }, b: { datetime: string }) =>
    a.datetime.localeCompare(b.datetime)
  );
  return NextResponse.json(filtered);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { groupArea, title, datetime, discordLink, createdBy, createdByName } = body;
  if (!groupArea || !title || !datetime || !createdBy) {
    return NextResponse.json({ error: "Məlumatlar tam deyil" }, { status: 400 });
  }
  const all = readAll();
  const meeting = {
    id: randomUUID(),
    groupArea,
    title: title.trim(),
    datetime,
    discordLink: discordLink?.trim() || "",
    createdBy,
    createdByName: createdByName || "",
    createdAt: new Date().toISOString(),
  };
  all.push(meeting);
  fs.writeFileSync(FILE, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true, meeting });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const orcid = req.nextUrl.searchParams.get("orcid");
  if (!id || !orcid) return NextResponse.json({ error: "id və orcid lazımdır" }, { status: 400 });
  const all = readAll();
  const idx = all.findIndex((m: { id: string; createdBy: string }) => m.id === id && m.createdBy === orcid);
  if (idx === -1) return NextResponse.json({ error: "Tapılmadı" }, { status: 404 });
  all.splice(idx, 1);
  fs.writeFileSync(FILE, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
