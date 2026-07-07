import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageTransition from "@/components/layout/PageTransition";
import ScrollObserver from "@/components/layout/ScrollObserver";
import DiscordButton from "@/components/layout/DiscordButton";
import AuthProvider from "@/components/layout/AuthProvider";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <AuthProvider>
      <NextIntlClientProvider messages={messages}>
        <ScrollObserver />
        <Navbar />
        <PageTransition>
          <main className="relative z-10">{children}</main>
        </PageTransition>
        <Footer />
        <DiscordButton />
      </NextIntlClientProvider>
    </AuthProvider>
  );
}
