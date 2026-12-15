import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import I18nProvider from "@/components/I18nProvider";
import Loading from "./loading";
import { getLocale } from "@/lib/i18n/server";
import { THEME_COLORS, themeScript } from "@/lib/theme";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext", "cyrillic"] });
// Mono is only used for code in notes, so don't make every page download it up front.
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext", "cyrillic"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.lectova.app"),
  title: "Lectova",
  description: "Snap the whiteboard. Get exam-ready notes, sorted by class and week.",
  openGraph: { siteName: "Lectova", type: "website" },
  // iPhone: open full-screen (no Safari bars) when started from the home screen.
  appleWebApp: { capable: true, title: "Lectova", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Two tags so the status bar matches the phone's light/dark setting; the theme script updates both.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Dark mode before the first paint (no white flash). suppressHydrationWarning: it adds data-theme to <html>. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-paper text-ink">
        {/* A spinner (not a blank page) while the language is read: this is what shows first. */}
        <Suspense fallback={<Loading />}>
          <WithLocale>{children}</WithLocale>
        </Suspense>
      </body>
    </html>
  );
}

/** Reads the UI language (cookie / browser) and shares it with client components. */
async function WithLocale({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale={await getLocale()}>{children}</I18nProvider>;
}
