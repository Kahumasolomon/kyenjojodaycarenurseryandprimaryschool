import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    title: settings.school_name,
    description: [settings.school_name, settings.motto, settings.location, "Daycare, Nursery and Primary education."].filter(Boolean).join(" — "),
    metadataBase: new URL("https://kyenjojodaycarenurseryandprimaryschool.online"),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [currentUser, settings] = await Promise.all([getCurrentUser(), getPublicSettings()]);
  return (
    <html lang="en">
      <body className="bg-background flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <Header settings={settings} />
        <div id="main-content" tabIndex={-1} className="flex-grow outline-none">{children}</div>
        {!currentUser && <Footer />}
      </body>
    </html>
  );
}
