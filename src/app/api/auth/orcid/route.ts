import { NextResponse } from "next/server";

export async function GET() {
  const clientId = process.env.ORCID_CLIENT_ID;
  const baseUrl = process.env.ORCID_BASE_URL || "https://orcid.org";
  const appBase = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001";
  const redirectUri = `${appBase}/api/auth/orcid/callback`;

  if (!clientId || clientId.startsWith("APP-XXX")) {
    // No credentials configured — redirect back with a flag so UI falls back to manual entry
    return NextResponse.redirect(`${appBase}/contact?orcid_mode=manual`);
  }

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    scope: "/authenticate",
    redirect_uri: redirectUri,
  });

  return NextResponse.redirect(`${baseUrl}/oauth/authorize?${params.toString()}`);
}

// Expose whether OAuth is configured (used by the contact page to decide which UI to show)
export async function POST() {
  const clientId = process.env.ORCID_CLIENT_ID;
  const configured = !!(clientId && !clientId.startsWith("APP-XXX"));
  return NextResponse.json({ configured });
}
