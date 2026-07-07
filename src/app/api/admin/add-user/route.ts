import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { verifyAdminToken } from "@/lib/adminAuth";

const FILE = path.join(process.cwd(), "data", "registrations.json");

function readAll() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, email, country, status, area, orcid, message, type } = body;

  if (!name || !email) {
    return NextResponse.json({ error: "Ad və email tələb olunur" }, { status: 400 });
  }

  const all = readAll();

  if (email && all.some((r: { email: string }) => r.email.toLowerCase() === email.toLowerCase())) {
    return NextResponse.json({ error: "Bu email artıq mövcuddur" }, { status: 409 });
  }
  if (orcid && all.some((r: { orcid: string }) => r.orcid && r.orcid.toUpperCase() === orcid.toUpperCase())) {
    return NextResponse.json({ error: "Bu ORCID artıq mövcuddur" }, { status: 409 });
  }

  const entry = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    country: country?.trim() || "",
    status: status?.trim() || "",
    area: area?.trim() || "",
    orcid: orcid?.trim().toUpperCase() || "",
    message: message?.trim() || "",
    createdAt: new Date().toISOString(),
    type: type === "other" ? "other" : "researcher",
  };

  all.push(entry);
  fs.writeFileSync(FILE, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true, entry });
}
