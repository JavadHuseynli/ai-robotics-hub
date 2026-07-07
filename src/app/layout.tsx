import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "IHRG — Beynəlxalq Qəhrəman Tədqiqatçılar Qrupu",
    template: "%s | IHRG",
  },
  description:
    "International Hero Researchers Group — a global scientific collaboration platform connecting researchers from countries around the world.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"),
  openGraph: {
    type: "website",
    siteName: "IHRG",
    title: "IHRG — International Hero Researchers Group",
    description:
      "A global scientific collaboration platform connecting researchers from countries around the world.",
  },
  twitter: {
    card: "summary_large_image",
    title: "IHRG — International Hero Researchers Group",
    description:
      "A global scientific collaboration platform connecting researchers from countries around the world.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6C47FF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
