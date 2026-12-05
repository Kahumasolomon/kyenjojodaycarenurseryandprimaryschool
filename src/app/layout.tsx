import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Lords Care Junior School — We Trust God For Success",
  description:
    "Lords Care Junior School, Kyenjojo, Uganda. Nursery and Primary education. Academics, teachers, admissions, news and contact.",
  metadataBase: new URL("https://placeholder-school-domain.example"),
  openGraph: {
    title: "Lords Care Junior School",
    description:
      "We Trust God For Success — Nursery & Primary School in Kyenjojo, Uganda.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}