"use client";
import { useState, useRef, useEffect } from "react";

export interface Country {
  code: string;
  name: string;
}

export const COUNTRIES: Country[] = [
  { code: "AF", name: "Əfqanıstan" },
  { code: "AL", name: "Albaniya" },
  { code: "DZ", name: "Əlcəzair" },
  { code: "AD", name: "Andorra" },
  { code: "AO", name: "Anqola" },
  { code: "AG", name: "Antiqua və Barbuda" },
  { code: "AR", name: "Argentina" },
  { code: "AM", name: "Ermənistan" },
  { code: "AU", name: "Avstraliya" },
  { code: "AT", name: "Avstriya" },
  { code: "AZ", name: "Azərbaycan" },
  { code: "BS", name: "Bahamalar" },
  { code: "BH", name: "Bəhreyn" },
  { code: "BD", name: "Banqladeş" },
  { code: "BB", name: "Barbados" },
  { code: "BY", name: "Belarus" },
  { code: "BE", name: "Belçika" },
  { code: "BZ", name: "Beliz" },
  { code: "BJ", name: "Benin" },
  { code: "BT", name: "Butan" },
  { code: "BO", name: "Boliviya" },
  { code: "BA", name: "Bosniya və Herseqovina" },
  { code: "BW", name: "Botsvana" },
  { code: "BR", name: "Braziliya" },
  { code: "BN", name: "Bruney" },
  { code: "BG", name: "Bolqarıstan" },
  { code: "BF", name: "Burkina Faso" },
  { code: "BI", name: "Burundi" },
  { code: "CV", name: "Kabo-Verde" },
  { code: "KH", name: "Kamboca" },
  { code: "CM", name: "Kamerun" },
  { code: "CA", name: "Kanada" },
  { code: "CF", name: "Mərkəzi Afrika Respublikası" },
  { code: "TD", name: "Çad" },
  { code: "CL", name: "Çili" },
  { code: "CN", name: "Çin" },
  { code: "CO", name: "Kolumbiya" },
  { code: "KM", name: "Komor adaları" },
  { code: "CG", name: "Konqo" },
  { code: "CR", name: "Kosta-Rika" },
  { code: "HR", name: "Xorvatiya" },
  { code: "CU", name: "Kuba" },
  { code: "CY", name: "Kipr" },
  { code: "CZ", name: "Çexiya" },
  { code: "DK", name: "Danimarka" },
  { code: "DJ", name: "Cibuti" },
  { code: "DM", name: "Dominika" },
  { code: "DO", name: "Dominikan Respublikası" },
  { code: "EC", name: "Ekvador" },
  { code: "EG", name: "Misir" },
  { code: "SV", name: "Salvador" },
  { code: "GQ", name: "Ekvatorial Qvineya" },
  { code: "ER", name: "Eritreya" },
  { code: "EE", name: "Estoniya" },
  { code: "SZ", name: "Svazilend" },
  { code: "ET", name: "Efiopiya" },
  { code: "FJ", name: "Fici" },
  { code: "FI", name: "Finlandiya" },
  { code: "FR", name: "Fransa" },
  { code: "GA", name: "Qabon" },
  { code: "GM", name: "Qambiya" },
  { code: "GE", name: "Gürcüstan" },
  { code: "DE", name: "Almaniya" },
  { code: "GH", name: "Qana" },
  { code: "GR", name: "Yunanıstan" },
  { code: "GD", name: "Qrenada" },
  { code: "GT", name: "Qvatemala" },
  { code: "GN", name: "Qvineya" },
  { code: "GW", name: "Qvineya-Bisau" },
  { code: "GY", name: "Qayana" },
  { code: "HT", name: "Haiti" },
  { code: "HN", name: "Honduras" },
  { code: "HU", name: "Macarıstan" },
  { code: "IS", name: "İslandiya" },
  { code: "IN", name: "Hindistan" },
  { code: "ID", name: "İndoneziya" },
  { code: "IR", name: "İran" },
  { code: "IQ", name: "İraq" },
  { code: "IE", name: "İrlandiya" },
  { code: "IL", name: "İsrail" },
  { code: "IT", name: "İtaliya" },
  { code: "JM", name: "Yamayka" },
  { code: "JP", name: "Yaponiya" },
  { code: "JO", name: "İordaniya" },
  { code: "KZ", name: "Qazaxıstan" },
  { code: "KE", name: "Keniya" },
  { code: "KI", name: "Kiribati" },
  { code: "KP", name: "Şimali Koreya" },
  { code: "KR", name: "Cənubi Koreya" },
  { code: "KW", name: "Küveyt" },
  { code: "KG", name: "Qırğızıstan" },
  { code: "LA", name: "Laos" },
  { code: "LV", name: "Latviya" },
  { code: "LB", name: "Livan" },
  { code: "LS", name: "Lesoto" },
  { code: "LR", name: "Liberiya" },
  { code: "LY", name: "Liviya" },
  { code: "LI", name: "Lixtenşteyn" },
  { code: "LT", name: "Litva" },
  { code: "LU", name: "Lüksemburq" },
  { code: "MG", name: "Madaqaskar" },
  { code: "MW", name: "Malavi" },
  { code: "MY", name: "Malayziya" },
  { code: "MV", name: "Maldiv adaları" },
  { code: "ML", name: "Mali" },
  { code: "MT", name: "Malta" },
  { code: "MH", name: "Marşal adaları" },
  { code: "MR", name: "Mavritaniya" },
  { code: "MU", name: "Mavriki" },
  { code: "MX", name: "Meksika" },
  { code: "FM", name: "Mikroneziya" },
  { code: "MD", name: "Moldova" },
  { code: "MC", name: "Monako" },
  { code: "MN", name: "Monqoliya" },
  { code: "ME", name: "Monteneqro" },
  { code: "MA", name: "Mərakeş" },
  { code: "MZ", name: "Mozambik" },
  { code: "MM", name: "Myanma" },
  { code: "NA", name: "Namibiya" },
  { code: "NR", name: "Nauru" },
  { code: "NP", name: "Nepal" },
  { code: "NL", name: "Niderlandlar" },
  { code: "NZ", name: "Yeni Zelandiya" },
  { code: "NI", name: "Nikaraqua" },
  { code: "NE", name: "Niger" },
  { code: "NG", name: "Nigeriya" },
  { code: "MK", name: "Şimali Makedoniya" },
  { code: "NO", name: "Norveç" },
  { code: "OM", name: "Oman" },
  { code: "PK", name: "Pakistan" },
  { code: "PW", name: "Palau" },
  { code: "PA", name: "Panama" },
  { code: "PG", name: "Papua Yeni Qvineya" },
  { code: "PY", name: "Paraqvay" },
  { code: "PE", name: "Peru" },
  { code: "PH", name: "Filippin" },
  { code: "PL", name: "Polşa" },
  { code: "PT", name: "Portuqaliya" },
  { code: "QA", name: "Qətər" },
  { code: "RO", name: "Rumıniya" },
  { code: "RU", name: "Rusiya" },
  { code: "RW", name: "Ruanda" },
  { code: "KN", name: "Sent-Kits və Nevis" },
  { code: "LC", name: "Sent-Lusiya" },
  { code: "VC", name: "Sent-Vinsent" },
  { code: "WS", name: "Samoa" },
  { code: "SM", name: "San-Marino" },
  { code: "ST", name: "San-Tome və Prinsipi" },
  { code: "SA", name: "Səudiyyə Ərəbistanı" },
  { code: "SN", name: "Seneqal" },
  { code: "RS", name: "Serbiya" },
  { code: "SC", name: "Seyşel adaları" },
  { code: "SL", name: "Sierra-Leone" },
  { code: "SG", name: "Sinqapur" },
  { code: "SK", name: "Slovakiya" },
  { code: "SI", name: "Sloveniya" },
  { code: "SB", name: "Solomon adaları" },
  { code: "SO", name: "Somali" },
  { code: "ZA", name: "Cənubi Afrika" },
  { code: "SS", name: "Cənubi Sudan" },
  { code: "ES", name: "İspaniya" },
  { code: "LK", name: "Şri-Lanka" },
  { code: "SD", name: "Sudan" },
  { code: "SR", name: "Surinam" },
  { code: "SE", name: "İsveç" },
  { code: "CH", name: "İsveçrə" },
  { code: "SY", name: "Suriya" },
  { code: "TW", name: "Tayvan" },
  { code: "TJ", name: "Tacikistan" },
  { code: "TZ", name: "Tanzaniya" },
  { code: "TH", name: "Tailand" },
  { code: "TL", name: "Şərqi Timor" },
  { code: "TG", name: "Toqo" },
  { code: "TO", name: "Tonqa" },
  { code: "TT", name: "Trinidad və Tobaqo" },
  { code: "TN", name: "Tunis" },
  { code: "TR", name: "Türkiyə" },
  { code: "TM", name: "Türkmənistan" },
  { code: "TV", name: "Tuvalu" },
  { code: "UG", name: "Uqanda" },
  { code: "UA", name: "Ukrayna" },
  { code: "AE", name: "BƏƏ" },
  { code: "GB", name: "Böyük Britaniya" },
  { code: "US", name: "ABŞ" },
  { code: "UY", name: "Uruqvay" },
  { code: "UZ", name: "Özbəkistan" },
  { code: "VU", name: "Vanuatu" },
  { code: "VE", name: "Venesuela" },
  { code: "VN", name: "Vyetnam" },
  { code: "YE", name: "Yəmən" },
  { code: "ZM", name: "Zambiya" },
  { code: "ZW", name: "Zimbabve" },
];

export function flagEmoji(code: string): string {
  return code.toUpperCase().replace(/./g, (c) =>
    String.fromCodePoint(127397 + c.charCodeAt(0))
  );
}

export function getCountryByCode(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code.toUpperCase());
}

interface CountrySelectProps {
  value: string;
  onChange: (name: string, code: string) => void;
  required?: boolean;
  name?: string;
}

export default function CountrySelect({ value, onChange, required, name = "country" }: CountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = COUNTRIES.find((c) => c.name === value || c.code === value);

  const filtered = search.trim()
    ? COUNTRIES.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase())
      )
    : COUNTRIES;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {/* Hidden input for form submission */}
      <input type="hidden" name={name} value={selected?.name ?? value} required={required} />

      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-left transition-colors cursor-pointer"
        style={{
          background: "var(--input-bg)",
          border: `1px solid ${open ? "rgba(108,71,255,0.6)" : "var(--input-border)"}`,
          color: selected ? "var(--fg)" : "var(--fg-dim)",
        }}
      >
        {selected ? (
          <>
            <span className="text-lg leading-none">{flagEmoji(selected.code)}</span>
            <span className="flex-1">{selected.name}</span>
          </>
        ) : (
          <span className="flex-1">Ölkə seçin...</span>
        )}
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ color: "var(--fg-dim)", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute z-50 left-0 right-0 mt-1.5 rounded-xl overflow-hidden shadow-xl"
          style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}
        >
          {/* Search */}
          <div className="p-2" style={{ borderBottom: "1px solid var(--divider)" }}>
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="13" height="13"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--fg-dim)" }}>
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ölkə axtar..."
                className="w-full rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none"
                style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          {/* List */}
          <ul className="overflow-y-auto" style={{ maxHeight: "220px" }}>
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm" style={{ color: "var(--fg-dim)" }}>Nəticə tapılmadı</li>
            ) : filtered.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => { onChange(c.name, c.code); setOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer"
                  style={{
                    background: selected?.code === c.code ? "rgba(108,71,255,0.1)" : "transparent",
                    color: selected?.code === c.code ? "#8B6FFF" : "var(--fg-muted)",
                  }}
                  onMouseEnter={(e) => {
                    if (selected?.code !== c.code)
                      (e.currentTarget as HTMLButtonElement).style.background = "var(--card-bg)";
                  }}
                  onMouseLeave={(e) => {
                    if (selected?.code !== c.code)
                      (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                  }}
                >
                  <span className="text-base leading-none w-6 text-center">{flagEmoji(c.code)}</span>
                  <span className="flex-1">{c.name}</span>
                  <span className="text-xs" style={{ color: "var(--fg-dim)" }}>{c.code}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
