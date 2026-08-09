import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, Fraunces } from "next/font/google";
import { PwaSetup } from "@/components/PwaSetup";
import { CookieConsent } from "@/components/CookieConsent";
import { ReferralCapture } from "@/components/ReferralCapture";
import "./globals.css";

// Tipografías:
//  · Figtree  → cuerpo de toda la app (legible, cálida; no es Inter).
//  · Bricolage → titulares del interior de la app (workspace, etc.).
//  · Fraunces → titulares SOLO de la landing (serif display cálida,
//    da autoridad tranquila). Se aplica con la clase font-serif; el
//    resto de la app no cambia.
const sans = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const serif = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
});

export const metadata: Metadata = {
  // URL pública (Vercel): base para enlaces absolutos en metadatos.
  metadataBase: process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL)
    : undefined,
  title: "FlowDesk — Tu negocio genera papeleo. FlowDesk lo hace por ti.",
  description:
    "Facturas, cobros y trámites: FlowDesk los prepara solos, para que tú te dediques a tu trabajo.",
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
      className={`${sans.variable} ${display.variable} ${serif.variable} h-full antialiased`}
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
