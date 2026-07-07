import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { Topic } from "../route";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

function readTopics(): Topic[] {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}

// POST: { topicId, type: "discord"|"googlemeet", title, datetime, link, createdBy }
export async function POST(req: NextRequest) {
  const { topicId, type, title, datetime, link, createdBy } = await req.json();
  if (!topicId || !type || !title || !createdBy) {
    return NextResponse.json({ error: "Parametrlər tam deyil" }, { status: 400 });
  }
  const all = readTopics();
  const topic = all.find(t => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Mövzu tapılmadı" }, { status: 404 });

  // Only members can create a meeting
  if (!topic.members.some(m => m.orcid === createdBy)) {
    return NextResponse.json({ error: "Yalnız üzvlər görüş yarada bilər" }, { status: 403 });
  }

  if (!topic.topicMeetings) topic.topicMeetings = [];
  const meeting = { id: randomUUID(), type, title: title.trim(), datetime: datetime || "", link: link?.trim() || "", createdBy, createdAt: new Date().toISOString() };
  topic.topicMeetings.push(meeting);
  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true, meeting });
}

// DELETE: ?topicId=...&meetingId=...&orcid=...
export async function DELETE(req: NextRequest) {
  const topicId = req.nextUrl.searchParams.get("topicId");
  const meetingId = req.nextUrl.searchParams.get("meetingId");
  const orcid = req.nextUrl.searchParams.get("orcid");
  if (!topicId || !meetingId || !orcid) return NextResponse.json({ error: "Parametrlər tam deyil" }, { status: 400 });

  const all = readTopics();
  const topic = all.find(t => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Tapılmadı" }, { status: 404 });

  const idx = (topic.topicMeetings || []).findIndex(m => m.id === meetingId && m.createdBy === orcid);
  if (idx === -1) return NextResponse.json({ error: "Tapılmadı" }, { status: 404 });
  topic.topicMeetings.splice(idx, 1);
  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
