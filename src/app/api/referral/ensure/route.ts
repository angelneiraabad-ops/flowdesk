// ============================================================
// POST /api/referral/ensure — garantiza que el usuario autenticado
// tiene código de referido y lo devuelve. Lo llama el panel al
// cargar. Idempotente.
// ============================================================

import { NextResponse } from "next/server";
import {
  bearerToken,
  hasServiceRole,
  verifySupabaseToken,
} from "@/lib/server/supabaseAdmin";
import { ensureReferral } from "@/lib/server/referralService";

export async function POST(request: Request) {
  const token = bearerToken(request);
  if (!token) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (!hasServiceRole()) {
    return NextResponse.json(
      { error: "Referidos no disponibles: falta SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 },
    );
  }

  const user = await verifySupabaseToken(token);
  if (!user) {
    return NextResponse.json({ error: "Sesión no válida." }, { status: 401 });
  }

  try {
    const referral = await ensureReferral(user.id);
    return NextResponse.json({ referral });
  } catch (error) {
    console.error("[referral/ensure] Error:", error);
    return NextResponse.json(
      { error: "No se pudo preparar tu código de referido." },
      { status: 500 },
    );
  }
}
