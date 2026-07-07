import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Topic } from "../route";

const TOPICS = path.join(process.cwd(), "data", "topics.json");

function readTopics(): Topic[] {
  try { return JSON.parse(fs.readFileSync(TOPICS, "utf8")); } catch { return []; }
}

// POST: { topicId, creatorOrcid, applicantOrcid, action: "approve"|"reject" }
export async function POST(req: NextRequest) {
  const { topicId, creatorOrcid, applicantOrcid, action } = await req.json();
  if (!topicId || !creatorOrcid || !applicantOrcid || !action) {
    return NextResponse.json({ error: "Parametrlər tam deyil" }, { status: 400 });
  }

  const all = readTopics();
  const topic = all.find(t => t.id === topicId);
  if (!topic) return NextResponse.json({ error: "Mövzu tapılmadı" }, { status: 404 });
  if (topic.createdBy !== creatorOrcid) return NextResponse.json({ error: "Yalnız yaradıcı qərar verə bilər" }, { status: 403 });

  const applicant = topic.applicants.find(a => a.orcid === applicantOrcid);
  if (!applicant) return NextResponse.json({ error: "Müraciət tapılmadı" }, { status: 404 });

  if (action === "approve") {
    applicant.status = "approved";
    if (!topic.members.some(m => m.orcid === applicantOrcid)) {
      topic.members.push({ orcid: applicantOrcid, name: applicant.name, joinedAt: new Date().toISOString() });
    }
  } else {
    applicant.status = "rejected";
  }

  fs.writeFileSync(TOPICS, JSON.stringify(all, null, 2));
  return NextResponse.json({ ok: true });
}
