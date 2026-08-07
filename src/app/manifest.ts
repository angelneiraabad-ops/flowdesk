import type { MetadataRoute } from "next";

// Manifest de la PWA: lo que hace a FlowDesk instalable como app
// en móvil y ordenador. Next lo sirve en /manifest.webmanifest y
// añade el <link> solo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FlowDesk — Deja de hacer lo que odias",
    short_name: "FlowDesk",
    description:
      "FlowDesk automatiza el papeleo de tu negocio —facturas, impagos, partes— para que vuelvas a lo tuyo.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f4",
    theme_color: "#15655b",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      // El mismo icono respeta la zona segura del formato maskable
      // (Android lo recorta en círculo o squircle sin perder nada).
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
