import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "registrations.json");

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.toLowerCase().trim();
  if (!email) return NextResponse.json({ found: false });
  try {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    const found = data.find(
      (r: { type: string; email: string; name: string }) =>
        r.type === "other" && r.email?.toLowerCase() === email
    );
    if (!found) return NextResponse.json({ found: false });
    return NextResponse.json({ found: true, name: found.name });
  } catch {
    return NextResponse.json({ found: false });
  }
}
