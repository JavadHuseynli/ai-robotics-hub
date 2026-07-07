import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  const appBase = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001";

  if (error || !code) {
    return NextResponse.redirect(`${appBase}/contact?orcid_error=denied`);
  }

  const clientId = process.env.ORCID_CLIENT_ID!;
  const clientSecret = process.env.ORCID_CLIENT_SECRET!;
  const orcidBase = process.env.ORCID_BASE_URL || "https://orcid.org";
  const redirectUri = `${appBase}/api/auth/orcid/callback`;

  try {
    // Exchange code for token
    const tokenRes = await fetch(`${orcidBase}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appBase}/contact?orcid_error=token`);
    }

    const tokenData = await tokenRes.json();
    const orcidId: string = tokenData.orcid;
    const name: string = tokenData.name || "";

    // Store verified ORCID in cookie (readable by client)
    const cookieStore = await cookies();
    cookieStore.set("orcid_verified", JSON.stringify({ orcid: orcidId, name }), {
      httpOnly: false,
      sameSite: "lax",
      maxAge: 60 * 30, // 30 minutes
      path: "/",
    });

    return NextResponse.redirect(`${appBase}/contact?orcid_ok=1`);
  } catch {
    return NextResponse.redirect(`${appBase}/contact?orcid_error=server`);
  }
}
