import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { verifyAdminToken } from "@/lib/adminAuth";

const FILE = path.join(process.cwd(), "data", "registrations.json");

function readAll() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { subject, body, discordLink, target, groupArea } = await req.json();
  if (!subject || !body) return NextResponse.json({ error: "Mövzu və mətn lazımdır" }, { status: 400 });

  type Reg = { name: string; email: string; type: string; area?: string };
  const all: Reg[] = readAll();
  let recipients: Reg[] = all.filter(r => !!r.email);

  if (target === "group" && groupArea) {
    recipients = recipients.filter(r => r.area === groupArea);
  } else if (target === "researchers") {
    recipients = recipients.filter(r => r.type === "researcher");
  } else if (target === "supporters") {
    recipients = recipients.filter(r => r.type === "other");
  }

  if (recipients.length === 0) return NextResponse.json({ error: "Uyğun alıcı tapılmadı" }, { status: 400 });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  const discordSection = discordLink
    ? `<p style="margin:16px 0;"><a href="${discordLink}" style="display:inline-block;background:#5865F2;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Discord-a Qoşul</a></p>`
    : "";

  let sent = 0;
  const errors: string[] = [];

  for (const r of recipients) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || "IHRG <noreply@ihrg.org>",
        to: r.email,
        subject,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#0f0f14;color:#e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="background:#6C47FF;padding:24px 32px;">
              <h2 style="margin:0;color:white;font-size:20px;">IHRG Platform</h2>
            </div>
            <div style="padding:32px;">
              <p style="margin:0 0 8px;color:#a0aec0;font-size:13px;">Hörmətli ${r.name},</p>
              <div style="white-space:pre-wrap;line-height:1.7;font-size:15px;color:#e2e8f0;">${body}</div>
              ${discordSection}
              <hr style="border:none;border-top:1px solid #2d2d3a;margin:24px 0;"/>
              <p style="margin:0;font-size:12px;color:#718096;">IHRG · International Humanitarian Research Group</p>
            </div>
          </div>`,
      });
      sent++;
    } catch (e) {
      errors.push(`${r.email}: ${String(e)}`);
    }
  }

  return NextResponse.json({ ok: true, sent, total: recipients.length, errors });
}
