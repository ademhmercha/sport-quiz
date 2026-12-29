import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/LangProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saut en longueur – Conscience corporelle",
  description: "Questionnaire et appel pour les séances d'EPS",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#f5f5f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr">
      <body className="min-h-dvh bg-[#F5F5F2] text-black antialiased">
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
