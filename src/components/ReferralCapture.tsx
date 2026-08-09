"use client";

// ============================================================
// Captura de referido: si el visitante llega con ?ref=CODIGO, se
// guarda en localStorage (atribución de PRIMER contacto: no se
// pisa si ya había uno) y sobrevive a la navegación hasta el alta.
// No pinta nada. La atribución real la hace el servidor tras el
// registro (ver src/lib/referralClient.ts).
// ============================================================

import { useEffect } from "react";

export const PENDING_REF_KEY = "flowdesk.pendingRef";

export function ReferralCapture() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!code) return;
    // Primer contacto: no sobreescribir un código anterior.
    if (!localStorage.getItem(PENDING_REF_KEY)) {
      localStorage.setItem(PENDING_REF_KEY, code.trim().toUpperCase());
    }
  }, []);

  return null;
}
