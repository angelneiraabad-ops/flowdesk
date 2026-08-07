"use client";

// ============================================================
// Consentimiento de cookies + carga de píxeles de remarketing.
//
// Reglas (honestas y simples, en línea con la normativa europea):
//  · Sin IDs configurados no se carga NADA — ni banner: no hay
//    cookies de seguimiento que consentir.
//  · Con IDs, el banner pregunta una vez; la decisión se recuerda.
//  · Los píxeles (Meta y/o Google) SOLO se inyectan tras aceptar.
//    Rechazar significa cero scripts de terceros.
//
// Los IDs viven en variables de entorno públicas (ver .env.example
// y README para crearlos): sin nombres ni IDs en el código.
// ============================================================

import { useEffect, useState } from "react";
import Script from "next/script";

const CONSENT_KEY = "flowdesk.cookieConsent";

// Inlinadas en build por ser NEXT_PUBLIC_*.
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const GOOGLE_TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;

type Consent = "accepted" | "rejected" | null;

export function CookieConsent() {
  const pixelsConfigured = Boolean(META_PIXEL_ID || GOOGLE_TAG_ID);
  const [state, setState] = useState<{ loaded: boolean; consent: Consent }>({
    loaded: false,
    consent: null,
  });
  const consent = state.consent;

  useEffect(() => {
    // localStorage solo existe en el navegador: leerlo al montar es
    // el patrón esperado para restaurar la decisión guardada.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ loaded: true, consent: readStoredConsent() });
  }, []);

  function decide(decision: Exclude<Consent, null>) {
    localStorage.setItem(CONSENT_KEY, decision);
    setState({ loaded: true, consent: decision });
  }

  // Sin píxeles configurados no hay nada que consentir ni cargar.
  if (!pixelsConfigured || !state.loaded) return null;

  return (
    <>
      {consent === null && (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-5 shadow-lg">
          <p className="text-sm text-ink">
            <span className="font-semibold">Cookies de publicidad:</span>{" "}
            usamos píxeles de Meta y Google para saber qué campañas funcionan
            y poder mostrarte anuncios relevantes. Solo se activan si aceptas;
            si rechazas, no se carga ningún script de terceros.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => decide("accepted")}
              className="rounded-full bg-brand px-6 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => decide("rejected")}
              className="rounded-full border border-line px-6 py-2 text-sm font-semibold text-muted transition hover:text-ink"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Píxeles: SOLO tras consentimiento explícito. Miden la visita
          inicial (suficiente para acumular audiencia de remarketing). */}
      {consent === "accepted" && META_PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
        </Script>
      )}
      {consent === "accepted" && GOOGLE_TAG_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-tag" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GOOGLE_TAG_ID}');`}
          </Script>
        </>
      )}
    </>
  );
}

function readStoredConsent(): Consent {
  const stored = localStorage.getItem(CONSENT_KEY);
  return stored === "accepted" || stored === "rejected" ? stored : null;
}
