import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";

function signToken(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  const validUser = process.env.ADMIN_USERNAME || "admin";
  const validPass = process.env.ADMIN_PASSWORD || "ihrg-admin-2025";
  const secret = process.env.ADMIN_SECRET || "fallback-secret";

  if (username !== validUser || password !== validPass) {
    return NextResponse.json({ error: "Yanlış istifadəçi adı və ya şifrə" }, { status: 401 });
  }

  const payload = `${username}:${Date.now()}`;
  const token = `${Buffer.from(payload).toString("base64")}.${signToken(payload, secret)}`;

  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_token", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8 hours
    path: "/",
  });
  return res;
}
