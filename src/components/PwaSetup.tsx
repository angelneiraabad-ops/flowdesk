"use client";

// ============================================================
// Puesta en marcha de la PWA desde el navegador:
//  1. Registra el service worker (lo que habilita instalar la app
//     y abrirla sin conexión).
//  2. En iPhone/iPad muestra un aviso descartable explicando cómo
//     instalarla, porque Safari no ofrece el aviso automático que
//     sí muestran Chrome/Edge/Android.
// Se monta una vez en el layout y no pinta nada en el resto de
// plataformas.
// ============================================================

import { useEffect, useState } from "react";

const IOS_HINT_DISMISSED_KEY = "flowdesk.iosHintDismissed";

export function PwaSetup() {
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("[pwa] No se pudo registrar el service worker:", error);
      });
    }

    // Aviso solo para iOS, fuera de la app instalada y no descartado.
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // Safari antiguo expone su propia marca no estándar.
      ("standalone" in navigator &&
        (navigator as { standalone?: boolean }).standalone === true);
    const dismissed = localStorage.getItem(IOS_HINT_DISMISSED_KEY) === "1";

    // userAgent/localStorage solo existen en el navegador: leerlos en
    // el efecto de montaje es el patrón esperado para esta decisión.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isIos && !isStandalone && !dismissed) setShowIosHint(true);
  }, []);

  function dismissHint() {
    localStorage.setItem(IOS_HINT_DISMISSED_KEY, "1");
    setShowIosHint(false);
  }

  if (!showIosHint) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-line bg-surface p-4 shadow-lg">
      <div className="flex items-start gap-3">
        <span className="font-display text-lg font-bold text-brand-deep">
          F<span className="text-accent">.</span>
        </span>
        <p className="flex-1 text-sm text-ink">
          <span className="font-semibold">Instala FlowDesk en tu iPhone:</span>{" "}
          en Safari, toca <span className="font-semibold">Compartir</span> (el
          cuadrado con flecha) y elige{" "}
          <span className="font-semibold">«Añadir a pantalla de inicio»</span>.
        </p>
        <button
          type="button"
          onClick={dismissHint}
          aria-label="Cerrar aviso"
          className="rounded-full px-2 text-lg leading-none text-muted transition hover:text-ink"
        >
          ×
        </button>
      </div>
    </div>
  );
}
