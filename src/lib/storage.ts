// ============================================================
// Capa de persistencia de FlowDesk. Doble modo:
//
//   · Con Supabase configurado → los datos viven en la tabla
//     user_state (una fila por usuario, protegida por RLS), y el
//     usuario los recupera desde cualquier navegador al iniciar
//     sesión.
//   · Sin configurar (modo invitado) → PLACEHOLDER: sessionStorage,
//     como en las fases anteriores, para que el proyecto arranque
//     sin credenciales.
//
// Toda la API es async (hablar con Supabase es red). El resto de
// la aplicación no sabe en qué modo está: solo llama a estas
// funciones.
// ============================================================

import type {
  Invoice,
  PhasePlan,
  PlanProgress,
  Referral,
  Subscription,
  UserProfile,
  UserSettings,
} from "@/types";
import { EMPTY_SETTINGS } from "@/types";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const TABLE = "user_state";

/** Todo lo que la aplicación guarda de un usuario. */
export interface StoredState {
  profile: UserProfile | null;
  plan: PhasePlan | null;
  progress: PlanProgress | null;
  /** Historial de facturas aprobadas. */
  invoices: Invoice[];
  /** Configuración del usuario (tarifas, impuestos). */
  settings: UserSettings;
  /**
   * Suscripción del usuario; null = plan gratuito. La escribe el
   * webhook de pagos — el cliente solo la LEE.
   */
  subscription: Subscription | null;
  /** Datos de referido (código, créditos, a quién trajo); solo lectura. */
  referral: Referral | null;
}

// --- API pública --------------------------------------------

export async function saveProfile(profile: UserProfile): Promise<void> {
  if (!isSupabaseConfigured()) return guestWrite(GUEST_KEYS.profile, profile);
  await saveColumn("profile", profile);
}

export async function savePlan(plan: PhasePlan): Promise<void> {
  if (!isSupabaseConfigured()) return guestWrite(GUEST_KEYS.plan, plan);
  await saveColumn("plan", plan);
}

export async function saveProgress(progress: PlanProgress): Promise<void> {
  if (!isSupabaseConfigured()) return guestWrite(GUEST_KEYS.progress, progress);
  await saveColumn("progress", progress);
}

/** Guarda el historial completo de facturas del usuario. */
export async function saveInvoices(invoices: Invoice[]): Promise<void> {
  if (!isSupabaseConfigured()) return guestWrite(GUEST_KEYS.invoices, invoices);
  await saveColumn("invoices", invoices);
}

/** Guarda la configuración del usuario (tarifas, impuestos). */
export async function saveSettings(settings: UserSettings): Promise<void> {
  if (!isSupabaseConfigured()) return guestWrite(GUEST_KEYS.settings, settings);
  await saveColumn("settings", settings);
}

/** Carga todo el estado guardado del usuario de una sola vez. */
export async function loadState(): Promise<StoredState> {
  if (!isSupabaseConfigured()) {
    return {
      profile: guestRead<UserProfile>(GUEST_KEYS.profile),
      plan: guestRead<PhasePlan>(GUEST_KEYS.plan),
      progress: guestRead<PlanProgress>(GUEST_KEYS.progress),
      invoices: guestRead<Invoice[]>(GUEST_KEYS.invoices) ?? [],
      settings: guestRead<UserSettings>(GUEST_KEYS.settings) ?? EMPTY_SETTINGS,
      subscription: null, // en modo invitado no hay suscripciones
      referral: null, // ni referidos
    };
  }

  const userId = await currentUserId();
  if (!userId) {
    return {
      profile: null,
      plan: null,
      progress: null,
      invoices: [],
      settings: EMPTY_SETTINGS,
      subscription: null,
      referral: null,
    };
  }

  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("profile, plan, progress, invoices, settings, subscription, referral")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cargar tu espacio de trabajo: ${error.message}`);
  }
  return {
    profile: (data?.profile as UserProfile | null) ?? null,
    plan: (data?.plan as PhasePlan | null) ?? null,
    progress: (data?.progress as PlanProgress | null) ?? null,
    invoices: (data?.invoices as Invoice[] | null) ?? [],
    settings: (data?.settings as UserSettings | null) ?? EMPTY_SETTINGS,
    subscription: (data?.subscription as Subscription | null) ?? null,
    referral: (data?.referral as Referral | null) ?? null,
  };
}

/** Borra el perfil (al rehacer el cuestionario). */
export async function clearProfile(): Promise<void> {
  if (!isSupabaseConfigured()) {
    sessionStorage.removeItem(GUEST_KEYS.profile);
    return;
  }
  await saveColumn("profile", null);
}

/** Borra plan y progreso (al regenerar fases o rehacer el cuestionario). */
export async function clearWorkspace(): Promise<void> {
  if (!isSupabaseConfigured()) {
    sessionStorage.removeItem(GUEST_KEYS.plan);
    sessionStorage.removeItem(GUEST_KEYS.progress);
    return;
  }
  const userId = await currentUserId();
  if (!userId) return;
  const { error } = await getSupabase()
    .from(TABLE)
    .update({ plan: null, progress: null, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) {
    throw new Error(`No se pudo limpiar el espacio de trabajo: ${error.message}`);
  }
}

// --- Modo Supabase ------------------------------------------

async function currentUserId(): Promise<string | null> {
  const { data } = await getSupabase().auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Guarda una columna de la fila del usuario, creando la fila si no
 * existe (upsert). RLS garantiza que solo puede tocar la suya.
 */
async function saveColumn(
  column: "profile" | "plan" | "progress" | "invoices" | "settings",
  value: unknown,
): Promise<void> {
  const userId = await currentUserId();
  if (!userId) {
    throw new Error("No hay sesión iniciada: no se puede guardar.");
  }
  const { error } = await getSupabase()
    .from(TABLE)
    .upsert(
      { user_id: userId, [column]: value, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) {
    throw new Error(`No se pudo guardar (${column}): ${error.message}`);
  }
}

// --- Modo invitado ------------------------------------------
// PLACEHOLDER: sessionStorage mientras no haya Supabase configurado.

const GUEST_KEYS = {
  profile: "flowdesk.profile",
  plan: "flowdesk.plan",
  progress: "flowdesk.progress",
  invoices: "flowdesk.invoices",
  settings: "flowdesk.settings",
} as const;

function guestRead<T>(key: string): T | null {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function guestWrite(key: string, value: unknown): void {
  sessionStorage.setItem(key, JSON.stringify(value));
}
