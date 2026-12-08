import type { Metadata } from "next";
import "./globals.css";
import localFont from "next/font/local";

const inter = localFont({ src: "../../public/fonts/inter/InterVariable.woff2", variable: "--font-inter", weight: "400 700", display: "swap" });

export const metadata: Metadata = {
  title: "Linkapsi",
  description: "Página profissional para psicólogos",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} antialiased`}>{children}</body>
    </html>
  );
}
