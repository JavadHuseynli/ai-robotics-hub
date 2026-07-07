import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

export interface Applicant { orcid: string; name: string; appliedAt: string; status: "pending" | "approved" | "rejected"; }
export interface TopicMeeting { id: string; type: "discord" | "googlemeet"; title: string; datetime: string; link: string; createdBy: string; createdAt: string; }
export interface TopicMember  { orcid: string; name: string; joinedAt: string; }
export interface Topic {
  id: string; area: string; title: string; desc: string;
  createdBy: string; createdByName: string; createdAt: string;
  members: TopicMember[]; applicants: Applicant[]; topicMeetings: TopicMeeting[];
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function readTopics(): Topic[] {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}
function writeTopics(data: Topic[]) {
  fs.writeFileSync(TOPICS, JSON.stringify(data, null, 2), "utf8");
}

// Auto-expire: >7 days old AND no members beyond creator
function purgeExpired(all: Topic[]): Topic[] {
  const now = Date.now();
  const active = all.filter(t => {
    const age = now - new Date(t.createdAt).getTime();
    const hasOtherMembers = t.members.some(m => m.orcid !== t.createdBy);
    return age < WEEK_MS || hasOtherMembers;
  });
  if (active.length !== all.length) writeTopics(active);
  return active;
}

export async function GET(req: NextRequest) {
  const area = req.nextUrl.searchParams.get("area");
  const all = purgeExpired(readTopics());
  return NextResponse.json(area ? all.filter(t => t.area === area) : all);
}

export async function POST(req: NextRequest) {
  const { area, title, desc, createdBy, createdByName } = await req.json();
  if (!area || !title || !createdBy) {
    return NextResponse.json({ error: "Sahə, başlıq və ORCID tələb olunur" }, { status: 400 });
  }
  const all = readTopics();
  const topic: Topic = {
    id: randomUUID(), area, title: title.trim(), desc: desc?.trim() || "",
    createdBy, createdByName: createdByName || "",
    createdAt: new Date().toISOString(),
    members: [{ orcid: createdBy, name: createdByName || "", joinedAt: new Date().toISOString() }],
    applicants: [], topicMeetings: [],
  };
  all.push(topic);
  writeTopics(all);
  return NextResponse.json({ ok: true, topic });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const orcid = req.nextUrl.searchParams.get("orcid");
  if (!id || !orcid) return NextResponse.json({ error: "id və orcid lazımdır" }, { status: 400 });
  const all = readTopics();
  const idx = all.findIndex(t => t.id === id && t.createdBy === orcid);
  if (idx === -1) return NextResponse.json({ error: "Tapılmadı" }, { status: 404 });
  all.splice(idx, 1);
  writeTopics(all);
  return NextResponse.json({ ok: true });
}
