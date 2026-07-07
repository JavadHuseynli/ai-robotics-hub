import { createHmac } from "crypto";
import { NextRequest } from "next/server";

export function verifyAdminToken(req: NextRequest): boolean {
  const token = req.cookies.get("admin_token")?.value;
  if (!token) return false;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return false;
  const payload = Buffer.from(b64, "base64").toString("utf8");
  const secret = process.env.ADMIN_SECRET || "fallback-secret";
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  return sig === expected;
}
