import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Inter } from "next/font/google";
import "./globals.css";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#215344",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  return {
    title: {
      default: t.appName,
      template: `%s | ${t.appShortName}`,
    },
    description: t.tagline,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const session = await getSession();

  const navUser = session
    ? {
        role: session.role,
        displayName: session.advocateProfile
          ? pickLocalized(
              locale,
              session.advocateProfile.fullNameBn,
              session.advocateProfile.fullNameEn
            )
          : session.mobile,
      }
    : null;

  return (
    <html lang={locale} className={`${notoBengali.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <I18nProvider locale={locale}>
          <Navbar locale={locale} user={navUser} />
          <main className="flex-1">{children}</main>
          <Footer t={t} />
        </I18nProvider>
      </body>
    </html>
  );
}
