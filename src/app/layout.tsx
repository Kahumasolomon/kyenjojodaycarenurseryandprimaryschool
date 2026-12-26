import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Kyenjojo Day Care and Nursery School",
  description: "Quality Daycare, Nursery, and Primary education in Kyenjojo, Uganda. We Trust God For Success.",
  metadataBase: new URL("https://kyenjojodaycarenurseryandprimaryschool.online"),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const currentUser = await getCurrentUser();

  return (
    <html lang="en">
      <body className="bg-background flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <Header />
        <div id="main-content" tabIndex={-1} className="flex-grow outline-none">{children}</div>
        {!currentUser && <Footer />}
      </body>
    </html>
  );
}