import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const PROFILES = path.join(process.cwd(), "data", "profiles.json");
const REGS = path.join(process.cwd(), "data", "registrations.json");

interface Profile {
  orcid: string;
  bio: string;
  location: string;
  website: string;
  scopusId: string;
  twoFactor: { enabled: boolean; pin: string };
  updatedAt: string;
}

function readProfiles(): Profile[] {
  try { return JSON.parse(fs.readFileSync(PROFILES, "utf8")); } catch { return []; }
}
function readRegs() {
  try { return JSON.parse(fs.readFileSync(REGS, "utf8")); } catch { return []; }
}

export async function GET(req: NextRequest) {
  const orcid = req.nextUrl.searchParams.get("orcid");
  if (!orcid) return NextResponse.json({ error: "orcid lazımdır" }, { status: 400 });

  const regs = readRegs();
  const reg = regs.find((r: { orcid: string }) => r.orcid === orcid);
  if (!reg) return NextResponse.json({ error: "İstifadəçi tapılmadı" }, { status: 404 });

  const profiles = readProfiles();
  const profile = profiles.find((p) => p.orcid === orcid) || {
    orcid, bio: "", location: reg.country || "", website: "", scopusId: "",
    twoFactor: { enabled: false, pin: "" }, updatedAt: "",
  };

  return NextResponse.json({
    name: reg.name,
    email: reg.email,
    country: reg.country,
    status: reg.status,
    area: reg.area,
    createdAt: reg.createdAt,
    ...profile,
  });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { orcid, bio, location, website, scopusId, twoFactor } = body;
  if (!orcid) return NextResponse.json({ error: "orcid lazımdır" }, { status: 400 });

  const profiles = readProfiles();
  const idx = profiles.findIndex((p) => p.orcid === orcid);
  const updated: Profile = {
    orcid,
    bio: bio ?? "",
    location: location ?? "",
    website: website ?? "",
    scopusId: scopusId ?? "",
    twoFactor: twoFactor ?? { enabled: false, pin: "" },
    updatedAt: new Date().toISOString(),
  };
  if (idx === -1) profiles.push(updated);
  else profiles[idx] = updated;

  fs.writeFileSync(PROFILES, JSON.stringify(profiles, null, 2));
  return NextResponse.json({ ok: true });
}
