import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

function readTopics() {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}

export async function POST(req: NextRequest) {
  const { topicId, orcid } = await req.json();
  if (!topicId || !orcid) return NextResponse.json({ error: "topicId və orcid lazımdır" }, { status: 400 });

  const all = readTopics();
  const topic = all.find((t: { id: string }) => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Mövzu tapılmadı" }, { status: 404 });

  // Yaradanı çıxara bilməz
  if (topic.createdBy === orcid) {
    return NextResponse.json({ error: "Mövzunu yaradan üzv çıxa bilməz" }, { status: 400 });
  }

  topic.members = topic.members.filter((m: { orcid: string }) => m.orcid !== orcid);
  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
