import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { Registration } from "../register/route";

const DATA_FILE = path.join(process.cwd(), "data", "registrations.json");

function readData(): Registration[] {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function GET() {
  const data = readData();
  const total = data.length;

  // Only include researchers with ORCID in groups
  const researchers = data.filter(
    (r) => r.type !== "other" && r.orcid && r.orcid.length > 0 && r.area && r.area.length > 0
  );

  // Group by research area
  const groupMap: Record<string, { name: string; country: string; orcid: string; status: string }[]> = {};
  for (const r of researchers) {
    if (!groupMap[r.area]) groupMap[r.area] = [];
    groupMap[r.area].push({
      name: r.name,
      country: r.country,
      orcid: r.orcid,
      status: r.status,
    });
  }

  const groups = Object.entries(groupMap).map(([area, members]) => ({
    area,
    count: members.length,
    members,
  }));

  // Sort by member count descending
  groups.sort((a, b) => b.count - a.count);

  const researcherCount = researchers.length;
  const countryCount = new Set(researchers.map((r) => r.country).filter(Boolean)).size;
  const areaCount = groups.length;

  return NextResponse.json({ total, researcherCount, countryCount, areaCount, groups });
}
