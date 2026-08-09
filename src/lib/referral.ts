// ============================================================
// Referidos — helpers puros (sin red, testeables).
//
// La lógica de "quién trae a quién" y "cuánto crédito" vive aquí;
// los endpoints de servidor la usan y persisten el resultado. El
// modelo de datos es el tipo Referral (src/types/index.ts).
// ============================================================

import type { Referral } from "@/types";

/** Cuántos meses de crédito gana el referidor por cada alta de pago. */
export const CREDIT_MONTHS_PER_PAID_REFERRAL = 1;

/** Referral inicial de un usuario recién creado, con su código. */
export function createReferral(code: string): Referral {
  return {
    code,
    referredBy: null,
    referredByCode: null,
    credits: 0,
    referrals: [],
  };
}

/** Rellena con valores seguros un referral que pueda venir incompleto. */
export function normalizeReferral(
  referral: Partial<Referral> | null | undefined,
  fallbackCode: string,
): Referral {
  return {
    code: referral?.code ?? fallbackCode,
    referredBy: referral?.referredBy ?? null,
    referredByCode: referral?.referredByCode ?? null,
    credits: referral?.credits ?? 0,
    referrals: referral?.referrals ?? [],
    creditedReferrer: referral?.creditedReferrer,
    pendingCredits: referral?.pendingCredits,
  };
}

/**
 * Genera un código de referido legible: 8 caracteres sin vocales ni
 * dígitos confundibles (0/O, 1/I), para dictarlo sin errores. La
 * unicidad la garantiza el servidor reintentando ante colisión.
 */
export function generateReferralCode(): string {
  const alphabet = "BCDFGHJKLMNPQRSTVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

/** Enlace para compartir a partir de la URL pública y el código. */
export function buildReferralLink(appUrl: string, code: string): string {
  const base = appUrl.endsWith("/") ? appUrl.slice(0, -1) : appUrl;
  return `${base}/?ref=${encodeURIComponent(code)}`;
}

/** Identificador opaco y corto para anonimizar a un referido en la lista. */
export function anonymizeUserId(userId: string): string {
  // Basta con un prefijo estable: la fila solo la ve su dueño (RLS),
  // pero evitamos mostrar el id real del referido en la interfaz.
  return userId.replace(/-/g, "").slice(0, 6).toUpperCase();
}

// --- Cálculo del descuento por créditos (Parte 2) ------------

export interface CreditedCheckout {
  /** Meses gratis a aplicar en este alta (según créditos disponibles). */
  freeMonths: number;
  /** Fecha en que empezará a cobrarse (hoy + freeMonths meses). */
  startDate: Date;
  /** Nota legible para la interfaz. */
  note: string;
}

/**
 * Traduce los créditos disponibles en meses gratis para un alta.
 * Función pura: no consume créditos (eso lo hace el webhook cuando
 * la suscripción se activa de verdad). Es el cálculo; el punto donde
 * se convierte en descuento REAL está marcado en /api/checkout.
 */
export function computeCreditedCheckout(
  availableCredits: number,
  now: Date = new Date(),
): CreditedCheckout {
  const freeMonths = Math.max(0, Math.floor(availableCredits));
  const startDate = new Date(now);
  startDate.setMonth(startDate.getMonth() + freeMonths);
  return {
    freeMonths,
    startDate,
    note:
      freeMonths > 0
        ? `Tienes ${freeMonths} ${freeMonths === 1 ? "mes" : "meses"} de crédito: no se te cobrará hasta ${startDate.toISOString().slice(0, 10)}.`
        : "Sin créditos disponibles: el cobro empieza este mes.",
  };
}
