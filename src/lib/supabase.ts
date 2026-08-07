// ============================================================
// Cliente de Supabase para el navegador.
//
// Las claves salen SIEMPRE de variables de entorno (.env.local):
//   NEXT_PUBLIC_SUPABASE_URL       → URL del proyecto
//   NEXT_PUBLIC_SUPABASE_ANON_KEY  → clave pública (anon/publishable)
//
// La clave pública puede vivir en el navegador sin peligro: lo que
// protege los datos no es la clave, sino las políticas RLS de la
// base de datos (ver supabase/schema.sql). Sin claves configuradas,
// la aplicación funciona en "modo invitado" (sessionStorage).
// ============================================================

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** ¿Hay proyecto de Supabase configurado en .env.local? */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** Cliente único compartido. Lanza un error claro si falta configurar. */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase no está configurado: faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
    );
  }
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return client;
}
