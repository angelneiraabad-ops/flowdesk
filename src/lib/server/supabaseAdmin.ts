// ============================================================
// Acceso de servidor a Supabase — SOLO servidor.
//
// Reúne las operaciones que necesitan saltarse RLS (escribir en la
// fila de otro usuario, tocar el índice de códigos): todas usan la
// clave service_role, que JAMÁS debe salir del servidor (nada de
// NEXT_PUBLIC_, nunca en git). No importar desde componentes de
// cliente.
//
// Verificar la sesión de un usuario (verifySupabaseToken) NO usa
// service_role: valida el token contra Supabase Auth con la clave
// pública, y devuelve el usuario real (no nos fiamos de un id que
// diga el navegador).
// ============================================================

import "server-only";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** ¿Está la clave de servicio disponible? Sin ella no hay cruces. */
export function hasServiceRole(): boolean {
  return Boolean(SUPABASE_URL && SERVICE_KEY);
}

function requireConfig(): { url: string; serviceKey: string } {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    throw new Error(
      "Falta SUPABASE_SERVICE_ROLE_KEY (variable SOLO de servidor). " +
        "Necesaria para referidos y para el webhook de pagos.",
    );
  }
  return { url: SUPABASE_URL, serviceKey: SERVICE_KEY };
}

function serviceHeaders(): Record<string, string> {
  const { serviceKey } = requireConfig();
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };
}

/** Usuario autenticado a partir de su token (verificado por Supabase). */
export async function verifySupabaseToken(
  token: string,
): Promise<{ id: string; email: string } | null> {
  if (!SUPABASE_URL || !ANON_KEY) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { id?: string; email?: string };
  return data.id ? { id: data.id, email: data.email ?? "" } : null;
}

/** Extrae el token "Bearer …" de la cabecera Authorization. */
export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

// --- user_state ---------------------------------------------

/** Lee columnas de la fila de un usuario (o null si no existe). */
export async function getUserStateRow<T extends Record<string, unknown>>(
  userId: string,
  columns: string,
): Promise<T | null> {
  const { url } = requireConfig();
  const response = await fetch(
    `${url}/rest/v1/user_state?user_id=eq.${userId}&select=${columns}`,
    { headers: serviceHeaders() },
  );
  if (!response.ok) {
    throw new Error(`Supabase (lectura) HTTP ${response.status}.`);
  }
  const rows = (await response.json()) as T[];
  return rows[0] ?? null;
}

/** Escribe/mezcla columnas en la fila de un usuario (upsert por user_id). */
export async function upsertUserState(
  userId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const { url } = requireConfig();
  const response = await fetch(`${url}/rest/v1/user_state?on_conflict=user_id`, {
    method: "POST",
    headers: { ...serviceHeaders(), Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([
      { user_id: userId, ...patch, updated_at: new Date().toISOString() },
    ]),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Supabase (escritura) HTTP ${response.status}. ${detail.slice(0, 200)}`);
  }
}

// --- referral_codes (índice de códigos, server-only) ---------

export interface ReferralCodeRow {
  code: string;
  user_id: string | null;
  kind: "user" | "lifetime" | "commission";
  label: string | null;
  paid_signups: number;
}

/** Resuelve un código a su fila del índice (o null si no existe). */
export async function getReferralCode(
  code: string,
): Promise<ReferralCodeRow | null> {
  const { url } = requireConfig();
  const response = await fetch(
    `${url}/rest/v1/referral_codes?code=eq.${encodeURIComponent(code)}&select=code,user_id,kind,label,paid_signups`,
    { headers: serviceHeaders() },
  );
  if (!response.ok) {
    throw new Error(`Supabase (código) HTTP ${response.status}.`);
  }
  const rows = (await response.json()) as ReferralCodeRow[];
  return rows[0] ?? null;
}

/** El código de usuario ya registrado para ese user_id (o null). */
export async function getUserReferralCode(
  userId: string,
): Promise<string | null> {
  const { url } = requireConfig();
  const response = await fetch(
    `${url}/rest/v1/referral_codes?user_id=eq.${userId}&kind=eq.user&select=code`,
    { headers: serviceHeaders() },
  );
  if (!response.ok) {
    throw new Error(`Supabase (código usuario) HTTP ${response.status}.`);
  }
  const rows = (await response.json()) as Array<{ code: string }>;
  return rows[0]?.code ?? null;
}

/**
 * Registra el código de un usuario en el índice. Devuelve true si
 * quedó guardado, false si el código ya existía (colisión → el
 * llamador reintenta con otro).
 */
export async function insertUserReferralCode(
  code: string,
  userId: string,
): Promise<boolean> {
  const { url } = requireConfig();
  const response = await fetch(`${url}/rest/v1/referral_codes`, {
    method: "POST",
    headers: { ...serviceHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify([{ code, user_id: userId, kind: "user" }]),
  });
  if (response.status === 409) return false; // choque de clave única
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Supabase (alta código) HTTP ${response.status}. ${detail.slice(0, 200)}`);
  }
  return true;
}

/** Suma 1 al contador de altas de pago de un código de creador. */
export async function incrementCommissionCounter(code: string): Promise<void> {
  const current = await getReferralCode(code);
  if (!current) return;
  const { url } = requireConfig();
  const response = await fetch(
    `${url}/rest/v1/referral_codes?code=eq.${encodeURIComponent(code)}`,
    {
      method: "PATCH",
      headers: { ...serviceHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({ paid_signups: current.paid_signups + 1 }),
    },
  );
  if (!response.ok) {
    throw new Error(`Supabase (contador comisión) HTTP ${response.status}.`);
  }
}
