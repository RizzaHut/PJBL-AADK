import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { locales } from "@/i18n/config";
import type { Metadata } from "next";
import { Outfit, Tiny5 } from "next/font/google";
import "../globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit-loaded",
  display: "swap",
});
const pixel5 = Tiny5({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pixel5-loaded",
  display: "swap",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(locales, locale)) {
    notFound();
  }

  return locale === "en"
    ? {
        title: "AADK - What's Up With Consoles",
        description:
          "Console repair tutorials, console information, and a community for game console enthusiasts.",
      }
    : {
        title: "AADK - Ada Apa Dengan Konsol",
        description:
          "Platform tutorial perbaikan konsol game dan forum seputar konsol game",
      };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages({ locale });

  return (
    <html lang={locale} className={`${outfit.variable} ${pixel5.variable}`}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
