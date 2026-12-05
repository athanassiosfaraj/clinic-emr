import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Clinic EMR",
  description: "Free, open-source clinic management system",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir } = await getT();
  return (
    <html lang={locale} dir={dir} className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
