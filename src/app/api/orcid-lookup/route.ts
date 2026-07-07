import { NextRequest, NextResponse } from "next/server";

// Always use production public API for ORCID lookups — sandbox IDs are not real researchers
const PUB_BASE = "https://pub.orcid.org";

function isValidOrcid(id: string) {
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id);
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";

  if (!isValidOrcid(id)) {
    return NextResponse.json({ error: "Yanlış ORCID format." }, { status: 400 });
  }

  try {
    const [personRes, employmentsRes] = await Promise.all([
      fetch(`${PUB_BASE}/v3.0/${id}/person`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      }),
      fetch(`${PUB_BASE}/v3.0/${id}/employments`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      }),
    ]);

    if (personRes.status === 404) {
      return NextResponse.json({ error: "Bu ORCID iD tapılmadı. Düzgün yazdığınızı yoxlayın." }, { status: 404 });
    }
    if (!personRes.ok) {
      return NextResponse.json({ error: "ORCID serveri cavab vermədi." }, { status: 502 });
    }

    const person = await personRes.json();

    // Name
    const nameObj = person?.name;
    const firstName = nameObj?.["given-names"]?.value ?? "";
    const lastName = nameObj?.["family-name"]?.value ?? "";
    const creditName = nameObj?.["credit-name"]?.value ?? "";
    const fullName = creditName || [firstName, lastName].filter(Boolean).join(" ");

    // Biography
    const biography = person?.biography?.content ?? "";

    // Keywords
    const keywords: string[] = (person?.keywords?.keyword ?? []).map(
      (k: { content: string }) => k.content
    );

    // Researcher URLs
    const urls: { name: string; url: string }[] = (
      person?.["researcher-urls"]?.["researcher-url"] ?? []
    ).map((u: { "url-name": string; url: { value: string } }) => ({
      name: u["url-name"],
      url: u.url?.value,
    }));

    // Country (from addresses)
    const addresses = person?.addresses?.address ?? [];
    const country = addresses[0]?.country?.value ?? "";

    // Employments
    let institution = "";
    let department = "";
    let role = "";
    if (employmentsRes.ok) {
      const emp = await employmentsRes.json();
      const groups = emp?.["affiliation-group"] ?? [];
      if (groups.length > 0) {
        const summaries = groups[0]?.summaries ?? [];
        const latest = summaries[0]?.["employment-summary"];
        institution = latest?.organization?.name ?? "";
        department = latest?.["department-name"] ?? "";
        role = latest?.["role-title"] ?? "";
      }
    }

    return NextResponse.json({
      orcid: id,
      fullName,
      firstName,
      lastName,
      biography,
      keywords,
      urls,
      country,
      institution,
      department,
      role,
    });
  } catch {
    return NextResponse.json({ error: "ORCID məlumatları alınarkən xəta baş verdi." }, { status: 500 });
  }
}
