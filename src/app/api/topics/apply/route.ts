import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Topic } from "../route";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

function readTopics(): Topic[] {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}

export async function POST(req: NextRequest) {
  const { topicId, orcid, name } = await req.json();
  if (!topicId || !orcid || !name) return NextResponse.json({ error: "topicId, orcid, name lazımdır" }, { status: 400 });

  const all = readTopics();
  const topic = all.find(t => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Mövzu tapılmadı" }, { status: 404 });

  if (topic.createdBy === orcid) return NextResponse.json({ error: "Öz mövzunuza müraciət edə bilməzsiniz" }, { status: 400 });
  if (topic.members.some(m => m.orcid === orcid)) return NextResponse.json({ error: "Artıq üzvsünüz" }, { status: 400 });
  if (topic.applicants.some(a => a.orcid === orcid && a.status === "pending")) {
    return NextResponse.json({ error: "Müraciətiniz artıq gözləyir" }, { status: 400 });
  }

  // Remove any previous rejected entry and re-apply
  topic.applicants = topic.applicants.filter(a => a.orcid !== orcid);
  topic.applicants.push({ orcid, name, appliedAt: new Date().toISOString(), status: "pending" });

  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
