import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import "./globals.css";

const inter = localFont({
  src: [
    { path: "../fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

const barlow = localFont({
  src: [
    { path: "../fonts/barlow-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/barlow-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/barlow-latin-700-italic.woff2", weight: "700", style: "italic" },
    { path: "../fonts/barlow-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "../fonts/barlow-latin-800-italic.woff2", weight: "800", style: "italic" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

export const metadata: Metadata = {
  title: "THZ - Preparador Físico",
  description: "Treinos de Musculação, Corrida e Mobilidade com a THZ.",
  applicationName: "THZ",
  appleWebApp: { capable: true, title: "THZ", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f6" },
    { media: "(prefers-color-scheme: dark)", color: "#121417" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Tema: escolha do usuário (cookie, sincronizado com o perfil). Padrão: claro.
  const tema = (await cookies()).get("thz-tema")?.value === "escuro" ? "escuro" : "claro";
  return (
    <html lang="pt-BR" data-theme={tema} className={`${inter.variable} ${barlow.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
