// ============================================================
// Servicio de referidos — SOLO servidor.
//
// Orquesta la lógica de referral.ts con la persistencia de
// supabaseAdmin.ts. Toda escritura que cruza usuarios (acreditar a
// quien te trajo, conceder acceso vitalicio) pasa por aquí, con
// service_role y con guardas de integridad (una sola atribución,
// nunca auto-referencia).
// ============================================================

import "server-only";

import type { Referral, Subscription } from "@/types";
import {
  createReferral,
  generateReferralCode,
  normalizeReferral,
} from "@/lib/referral";
import { CREDIT_MONTHS_PER_PAID_REFERRAL } from "@/lib/referral";
import {
  getReferralCode,
  getUserReferralCode,
  getUserStateRow,
  incrementCommissionCounter,
  insertUserReferralCode,
  upsertUserState,
} from "@/lib/server/supabaseAdmin";

interface StateRow {
  referral: Referral | null;
  subscription: Subscription | null;
}

async function readState(userId: string): Promise<StateRow> {
  const row = await getUserStateRow<Record<string, unknown>>(
    userId,
    "referral,subscription",
  );
  return {
    referral: (row?.referral as Referral | null) ?? null,
    subscription: (row?.subscription as Subscription | null) ?? null,
  };
}

/**
 * Garantiza que el usuario tiene un código de referido (en el índice
 * y en su fila) y devuelve su Referral. Idempotente.
 */
export async function ensureReferral(userId: string): Promise<Referral> {
  const state = await readState(userId);

  // Código: el ya registrado en el índice manda; si no hay, se crea.
  let code = await getUserReferralCode(userId);
  if (!code) {
    code = await claimUniqueCode(userId);
  }

  const referral = state.referral
    ? normalizeReferral(state.referral, code)
    : createReferral(code);

  // Persistir solo si faltaba o el código difería (evita escrituras vacías).
  if (!state.referral || state.referral.code !== code) {
    referral.code = code;
    await upsertUserState(userId, { referral });
  }
  return referral;
}

/** Genera códigos hasta encontrar uno libre y lo registra para el usuario. */
async function claimUniqueCode(userId: string): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generateReferralCode();
    if (await insertUserReferralCode(candidate, userId)) return candidate;
  }
  throw new Error("No se pudo generar un código de referido único.");
}

export type AttributionResult =
  | { applied: true; kind: "user" | "lifetime" | "commission" }
  | { applied: false; reason: "already" | "self" | "unknown" };

/**
 * Registra la atribución de un usuario recién llegado con un código.
 * Reglas: una sola vez (inmutable), nunca auto-referencia. Según el
 * tipo de código concede crédito potencial, acceso vitalicio o marca
 * la comisión.
 */
export async function attributeReferral(
  userId: string,
  rawCode: string,
): Promise<AttributionResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { applied: false, reason: "unknown" };

  // El usuario debe tener su propio referral antes de atribuir.
  const referral = await ensureReferral(userId);

  // Atribución única e inmutable.
  if (referral.referredBy || referral.referredByCode) {
    return { applied: false, reason: "already" };
  }

  const codeRow = await getReferralCode(code);
  if (!codeRow) return { applied: false, reason: "unknown" };

  // --- Código de usuario normal ---
  if (codeRow.kind === "user") {
    if (!codeRow.user_id || codeRow.user_id === userId) {
      return { applied: false, reason: "self" }; // no puedes referirte a ti mismo
    }
    referral.referredBy = codeRow.user_id;
    referral.referredByCode = code;
    await upsertUserState(userId, { referral });
    await appendReferralToReferrer(codeRow.user_id, userId);
    return { applied: true, kind: "user" };
  }

  // --- Código de creador: vitalicio ---
  if (codeRow.kind === "lifetime") {
    referral.referredByCode = code;
    const subscription: Subscription = {
      plan: "pro",
      grant: "lifetime",
      status: "lifetime",
      provider: "creator-code",
    };
    await upsertUserState(userId, { referral, subscription });
    return { applied: true, kind: "lifetime" };
  }

  // --- Código de creador: comisión ---
  // El contador se incrementa cuando este usuario pase a pago (webhook).
  referral.referredByCode = code;
  await upsertUserState(userId, { referral });
  return { applied: true, kind: "commission" };
}

/**
 * Reserva créditos del usuario para un checkout: los pasa de
 * `credits` a `pendingCredits` (para que no se apliquen dos veces),
 * y devuelve cuántos meses gratis corresponden. Se finalizan cuando
 * la suscripción se activa (processPaidConversion) o deberían
 * liberarse si el checkout se abandona (ver README → modo real).
 */
export async function reserveCreditsForCheckout(
  userId: string,
): Promise<number> {
  const referral = await ensureReferral(userId);
  const freeMonths = Math.max(0, Math.floor(referral.credits));
  if (freeMonths === 0) return 0;

  referral.credits -= freeMonths;
  referral.pendingCredits = (referral.pendingCredits ?? 0) + freeMonths;
  await upsertUserState(userId, { referral });
  return freeMonths;
}

/**
 * Procesa la conversión a pago de un usuario (la llama el webhook al
 * activarse la suscripción). Idempotente vía la guarda
 * `creditedReferrer`:
 *   · acredita un mes a quien lo trajo (código de usuario),
 *   · o suma al contador del código de creador de comisión,
 *   · y finaliza (consume) los créditos que reservó en el checkout.
 */
export async function processPaidConversion(userId: string): Promise<void> {
  const referral = await ensureReferral(userId);

  // Consumir los créditos reservados en el checkout (ya aplicados
  // como meses gratis). Esto ocurre siempre que se active un pago.
  if (referral.pendingCredits && referral.pendingCredits > 0) {
    referral.pendingCredits = 0;
    await upsertUserState(userId, { referral });
  }

  // La acreditación al referidor / comisión ocurre una sola vez.
  if (referral.creditedReferrer) return;

  if (referral.referredBy) {
    await creditReferrer(referral.referredBy, userId);
  }
  if (referral.referredByCode) {
    const codeRow = await getReferralCode(referral.referredByCode);
    if (codeRow?.kind === "commission") {
      await incrementCommissionCounter(referral.referredByCode);
    }
  }

  referral.creditedReferrer = true;
  await upsertUserState(userId, { referral });
}

/** Suma un mes de crédito al referidor y marca al referido como "pago". */
async function creditReferrer(
  referrerId: string,
  referredUserId: string,
): Promise<void> {
  const referrer = await ensureReferral(referrerId);
  referrer.credits += CREDIT_MONTHS_PER_PAID_REFERRAL;

  const ref = referredUserId.replace(/-/g, "").slice(0, 6).toUpperCase();
  const existing = referrer.referrals.find((r) => r.ref === ref);
  if (existing) {
    existing.status = "pago";
  } else {
    referrer.referrals.push({
      ref,
      joinedAt: new Date().toISOString(),
      status: "pago",
    });
  }
  await upsertUserState(referrerId, { referral: referrer });
}

/** Añade a la lista del referidor una entrada anónima "registrado". */
async function appendReferralToReferrer(
  referrerId: string,
  referredUserId: string,
): Promise<void> {
  const state = await readState(referrerId);
  const referrer = state.referral
    ? normalizeReferral(state.referral, "")
    : null;
  // Si el referidor aún no tiene referral, lo creamos con su código.
  const base = referrer ?? (await ensureReferral(referrerId));

  const entry = {
    ref: referredUserId.replace(/-/g, "").slice(0, 6).toUpperCase(),
    joinedAt: new Date().toISOString(),
    status: "registrado" as const,
  };
  // Evita duplicar si el webhook/atribución se reintenta.
  if (base.referrals.some((r) => r.ref === entry.ref)) return;
  base.referrals = [...base.referrals, entry];
  await upsertUserState(referrerId, { referral: base });
}
