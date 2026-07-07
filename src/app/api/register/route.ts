import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "registrations.json");

function readData(): Registration[] {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeData(data: Registration[]) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

export interface Registration {
  id: string;
  name: string;
  email: string;
  country: string;
  status: string;
  area: string;
  orcid: string;
  message: string;
  createdAt: string;
  type: "researcher" | "other";
}

function validateOrcid(orcid: string): boolean {
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcid.trim().toUpperCase());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, country, status, area, orcid, message, type } = body;

    const regType: "researcher" | "other" = type === "other" ? "other" : "researcher";

    if (!name || !email) {
      return NextResponse.json({ error: "Ad və email tələb olunur." }, { status: 400 });
    }

    if (regType === "researcher") {
      if (!country || !area || !orcid) {
        return NextResponse.json({ error: "Bütün məcburi sahələri doldurun." }, { status: 400 });
      }
      if (!validateOrcid(orcid)) {
        return NextResponse.json(
          { error: "ORCID ID formatı yanlışdır. Düzgün format: 0000-0000-0000-0000" },
          { status: 400 }
        );
      }
    }

    const existing = readData();

    if (regType === "researcher" && orcid) {
      if (existing.some((r) => r.orcid && r.orcid.toUpperCase() === orcid.trim().toUpperCase())) {
        return NextResponse.json(
          { error: "Bu ORCID ID ilə artıq qeydiyyat mövcuddur." },
          { status: 409 }
        );
      }
    }

    if (existing.some((r) => r.email.toLowerCase() === email.toLowerCase())) {
      return NextResponse.json(
        { error: "Bu email ilə artıq qeydiyyat mövcuddur." },
        { status: 409 }
      );
    }

    const newEntry: Registration = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      country: country?.trim() || "",
      status: status || "",
      area: regType === "other" ? "" : area?.trim() || "",
      orcid: regType === "researcher" ? orcid.trim().toUpperCase() : "",
      message: message?.trim() || "",
      createdAt: new Date().toISOString(),
      type: regType,
    };

    existing.push(newEntry);
    writeData(existing);

    return NextResponse.json({ success: true, id: newEntry.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Server xətası baş verdi." }, { status: 500 });
  }
}

export async function GET() {
  const data = readData();
  return NextResponse.json({ count: data.length });
}
