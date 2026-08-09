import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { PwaSetup } from "@/components/PwaSetup";
import { CookieConsent } from "@/components/CookieConsent";
import { ReferralCapture } from "@/components/ReferralCapture";
import "./globals.css";

// Tipografías: Bricolage para titulares (con carácter, cercana),
// Figtree para texto (legible y amable). Se exponen como variables
// CSS que consume globals.css / Tailwind (font-display, font-sans).
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const sans = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // URL pública (Vercel): base para enlaces absolutos en metadatos.
  metadataBase: process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL)
    : undefined,
  title: "FlowDesk — Deja de hacer lo que odias. Vuelve a lo tuyo.",
  description:
    "FlowDesk automatiza el papeleo de tu negocio —facturas, impagos, partes— para que dediques tu tiempo a tu especialidad.",
  // PWA: icono para iOS y comportamiento al añadir a pantalla de inicio.
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "FlowDesk", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#15655b", // barra del navegador/app en verde de marca
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${display.variable} ${sans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ReferralCapture />
        <PwaSetup />
        <CookieConsent />
      </body>
    </html>
  );
}
