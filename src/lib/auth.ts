// ============================================================
// Capa de autenticación: la ÚNICA puerta a Supabase Auth.
//
// El resto de la aplicación solo conoce estas funciones; si el día
// de mañana cambiamos de proveedor de auth, se toca solo este
// archivo (mismo principio que el aiClient con los modelos de IA).
// ============================================================

import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export interface AuthUser {
  id: string;
  email: string | null;
}

/**
 * ¿Está activada la autenticación? Va ligada a tener Supabase
 * configurado: sin claves, la app funciona en modo invitado y no
 * pide iniciar sesión.
 */
export function isAuthEnabled(): boolean {
  return isSupabaseConfigured();
}

/**
 * Crea una cuenta con email y contraseña. Si el proyecto tiene
 * activada la confirmación por correo, no habrá sesión hasta que
 * el usuario pulse el enlace del email (needsEmailConfirmation).
 */
export async function signUp(
  email: string,
  password: string,
): Promise<{ needsEmailConfirmation: boolean }> {
  const { data, error } = await getSupabase().auth.signUp({ email, password });
  if (error) throw new Error(translateAuthError(error.message));
  return { needsEmailConfirmation: !data.session };
}

/** Inicia sesión con email y contraseña. */
export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(translateAuthError(error.message));
}

/** Cierra la sesión actual. */
export async function signOut(): Promise<void> {
  await getSupabase().auth.signOut();
}

/**
 * Usuario con sesión iniciada, o null. Lee la sesión guardada en el
 * navegador (rápido, sin red): suficiente para decidir qué pantalla
 * mostrar. La seguridad real de los datos la imponen las políticas
 * RLS de la base de datos, no este chequeo.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isAuthEnabled()) return null;
  const { data } = await getSupabase().auth.getSession();
  const user = data.session?.user;
  return user ? { id: user.id, email: user.email ?? null } : null;
}

/**
 * Token de acceso de la sesión actual, para llamar a nuestras APIs
 * que verifican al usuario en el servidor (p. ej. el checkout).
 */
export async function getAccessToken(): Promise<string | null> {
  if (!isAuthEnabled()) return null;
  const { data } = await getSupabase().auth.getSession();
  return data.session?.access_token ?? null;
}

/** Traduce los errores más comunes de Supabase Auth al castellano. */
function translateAuthError(message: string): string {
  const known: Record<string, string> = {
    "Invalid login credentials": "Email o contraseña incorrectos.",
    "User already registered": "Ya existe una cuenta con ese email.",
    "Password should be at least 6 characters.":
      "La contraseña debe tener al menos 6 caracteres.",
    "Email not confirmed":
      "Tu email aún no está confirmado: revisa tu bandeja de entrada.",
    "email rate limit exceeded":
      "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.",
  };
  return known[message] ?? `No se pudo completar la operación: ${message}`;
}
