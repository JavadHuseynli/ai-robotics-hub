import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const REGS = path.join(process.cwd(), "data", "registrations.json");

const VALID_AREAS = [
  "Texnologiya və Süni İntellekt", "Data Analitika", "Kibertəhlükəsizlik",
  "Təhsil və Pedaqogika", "Səhiyyə və Tibb", "Sosial Elmlər",
  "İqtisadiyyat və İdarəetmə", "Mühəndislik", "Ekologiya",
  "Humanitar Elmlər", "İnnovasiya və Startap", "Rəqəmsal Transformasiya",
];

export async function POST(req: NextRequest) {
  const { orcid, newArea } = await req.json();
  if (!orcid || !newArea) return NextResponse.json({ error: "orcid və newArea tələb olunur" }, { status: 400 });
  if (!VALID_AREAS.includes(newArea)) return NextResponse.json({ error: "Etibarsız sahə" }, { status: 400 });

  let regs: { orcid: string; area: string; [key: string]: unknown }[];
  try { regs = JSON.parse(fs.readFileSync(REGS, "utf8")); } catch { return NextResponse.json({ error: "Məlumat oxunmadı" }, { status: 500 }); }

  const idx = regs.findIndex(r => r.orcid?.toUpperCase() === orcid.toUpperCase());
  if (idx === -1) return NextResponse.json({ error: "İstifadəçi tapılmadı" }, { status: 404 });

  regs[idx].area = newArea;
  fs.writeFileSync(REGS, JSON.stringify(regs, null, 2));
  return NextResponse.json({ ok: true, area: newArea });
}
