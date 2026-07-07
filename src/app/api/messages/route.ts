import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";

const MSG_FILE = path.join(process.cwd(), "data", "messages.json");
const REG_FILE = path.join(process.cwd(), "data", "registrations.json");

export interface Message {
  id: string;
  fromName: string;
  fromOrcid: string;   // ORCID users
  fromEmail: string;   // Google users
  fromType: "orcid" | "google";
  toOrcid: string;
  toName: string;
  text: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  createdAt: string;
  read: boolean;
}

interface Registration { name: string; email: string; orcid: string; }

function readMessages(): Message[] {
  try { return JSON.parse(fs.readFileSync(MSG_FILE, "utf8")); } catch { return []; }
}
function writeMessages(data: Message[]) {
  fs.writeFileSync(MSG_FILE, JSON.stringify(data, null, 2), "utf8");
}
function readRegistrations(): Registration[] {
  try { return JSON.parse(fs.readFileSync(REG_FILE, "utf8")); } catch { return []; }
}

async function sendEmailNotification(
  to: string, toName: string, fromName: string, fromId: string, text: string, fileName?: string
) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || SMTP_USER.includes("your@")) return;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
    secure: false, auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const fileNote = fileName ? `<p style="margin:8px 0;font-size:12px;color:#888">📎 ${fileName}</p>` : "";
  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER, to,
    subject: `IHRG: ${fromName} sizə mesaj göndərdi`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0c0c12;color:#e8e8f0;padding:32px;border-radius:16px">
      <div style="margin-bottom:24px"><span style="background:#6C47FF;color:white;font-weight:bold;padding:6px 14px;border-radius:8px;font-size:13px">IHRG</span></div>
      <h2 style="color:#fff;margin-bottom:8px">Yeni mesajınız var</h2>
      <p style="color:#9999bb;margin-bottom:24px">Salam <strong style="color:#e8e8f0">${toName}</strong>,</p>
      <div style="background:#12121a;border:1px solid #2a2a3a;border-radius:12px;padding:20px;margin-bottom:24px">
        <p style="color:#8B6FFF;font-size:12px;margin-bottom:4px;font-weight:600">Göndərən</p>
        <p style="color:#fff;font-weight:bold">${fromName}</p>
        <p style="color:#666;font-size:12px;font-family:monospace">${fromId}</p>
        <hr style="border-color:#2a2a3a;margin:16px 0"/>
        <p style="color:#9999bb;font-size:13px;line-height:1.7;white-space:pre-wrap">${text}</p>
        ${fileNote}
      </div>
    </div>`,
  });
}

// POST — send message
export async function POST(req: NextRequest) {
  try {
    const { fromName, fromOrcid, fromEmail, fromType, toOrcid, text, fileUrl, fileName, fileSize } = await req.json();

    if (!fromName || !toOrcid || (!fromOrcid && !fromEmail) || (!text?.trim() && !fileUrl)) {
      return NextResponse.json({ error: "Lazımi sahələr doldurulmayıb." }, { status: 400 });
    }

    const registrations = readRegistrations();
    const recipient = registrations.find(r => r.orcid?.toUpperCase() === toOrcid.toUpperCase());
    if (!recipient) return NextResponse.json({ error: "Alıcı tapılmadı." }, { status: 404 });

    const msg: Message = {
      id: crypto.randomUUID(),
      fromName: fromName.trim(),
      fromOrcid: fromOrcid?.trim().toUpperCase() || "",
      fromEmail: fromEmail?.trim().toLowerCase() || "",
      fromType: fromType || (fromOrcid ? "orcid" : "google"),
      toOrcid: toOrcid.trim().toUpperCase(),
      toName: recipient.name,
      text: text?.trim() || "",
      fileUrl: fileUrl || "",
      fileName: fileName || "",
      fileSize: fileSize || 0,
      createdAt: new Date().toISOString(),
      read: false,
    };

    const messages = readMessages();
    messages.push(msg);
    writeMessages(messages);

    if (recipient.email) {
      const fromId = fromOrcid || fromEmail || "";
      sendEmailNotification(recipient.email, recipient.name, fromName, fromId, msg.text, fileName).catch(() => {});
    }

    return NextResponse.json({ success: true, id: msg.id, message: msg }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Server xətası." }, { status: 500 });
  }
}

// GET — fetch messages (inbox + sent for a user)
export async function GET(req: NextRequest) {
  const orcid = req.nextUrl.searchParams.get("orcid");
  const email = req.nextUrl.searchParams.get("email");
  const withOrcid = req.nextUrl.searchParams.get("with"); // for conversation view
  const mode = req.nextUrl.searchParams.get("mode"); // "conversation" | "inbox"

  if (!orcid && !email) return NextResponse.json({ error: "orcid və ya email tələb olunur." }, { status: 400 });

  const messages = readMessages();

  if (mode === "conversation" && orcid && withOrcid) {
    // Get full conversation between two ORCIDs
    const conv = messages.filter(m =>
      (m.fromOrcid === orcid.toUpperCase() && m.toOrcid === withOrcid.toUpperCase()) ||
      (m.fromOrcid === withOrcid.toUpperCase() && m.toOrcid === orcid.toUpperCase())
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    // Mark received as read
    let changed = false;
    messages.forEach(m => {
      if (m.toOrcid === orcid.toUpperCase() && m.fromOrcid === withOrcid.toUpperCase() && !m.read) {
        m.read = true; changed = true;
      }
    });
    if (changed) writeMessages(messages);

    return NextResponse.json({ messages: conv });
  }

  // All messages where user is involved (inbox + sent)
  let mine: Message[];
  if (orcid) {
    mine = messages.filter(m =>
      m.toOrcid === orcid.toUpperCase() || m.fromOrcid === orcid.toUpperCase()
    );
  } else {
    mine = messages.filter(m => m.fromEmail === email!.toLowerCase());
  }

  mine.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Group into conversations
  const convMap = new Map<string, { partner: string; partnerName: string; partnerOrcid: string; last: Message; unread: number }>();
  for (const m of mine) {
    const isFromMe = orcid ? m.fromOrcid === orcid.toUpperCase() : m.fromEmail === email!.toLowerCase();
    const partnerOrcid = isFromMe ? m.toOrcid : m.fromOrcid;
    const partnerName = isFromMe ? m.toName : m.fromName;
    const key = partnerOrcid || (isFromMe ? m.toOrcid : m.fromEmail);

    if (!convMap.has(key)) {
      convMap.set(key, { partner: key, partnerName, partnerOrcid, last: m, unread: 0 });
    }
    if (!isFromMe && !m.read) convMap.get(key)!.unread++;
  }

  // Mark inbox as read
  let changed = false;
  messages.forEach(m => {
    if (orcid && m.toOrcid === orcid.toUpperCase() && !m.read) { m.read = true; changed = true; }
  });
  if (changed) writeMessages(messages);

  return NextResponse.json({
    messages: mine,
    conversations: Array.from(convMap.values()).sort((a, b) =>
      new Date(b.last.createdAt).getTime() - new Date(a.last.createdAt).getTime()
    ),
    total: mine.length,
  });
}
