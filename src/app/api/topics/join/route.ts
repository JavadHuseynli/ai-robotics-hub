import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

function readTopics() {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}

export async function POST(req: NextRequest) {
  const { topicId, orcid, name } = await req.json();
  if (!topicId || !orcid) return NextResponse.json({ error: "topicId və orcid lazımdır" }, { status: 400 });

  const all = readTopics();
  const topic = all.find((t: { id: string }) => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Mövzu tapılmadı" }, { status: 404 });

  if (topic.members.some((m: { orcid: string }) => m.orcid === orcid)) {
    return NextResponse.json({ error: "Artıq üzvsünüz" }, { status: 409 });
  }

  topic.members.push({ orcid, name: name || "", joinedAt: new Date().toISOString() });
  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
