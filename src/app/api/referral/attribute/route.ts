// ============================================================
// POST /api/referral/attribute — registra con qué código llegó el
// usuario autenticado. Lo llama el cliente tras el alta (con el
// código guardado desde ?ref=). El servidor decide y persiste:
// aquí no se fía de nada que diga el navegador salvo el propio
// código, que se resuelve contra el índice.
// ============================================================

import { NextResponse } from "next/server";
import {
  bearerToken,
  hasServiceRole,
  verifySupabaseToken,
} from "@/lib/server/supabaseAdmin";
import { attributeReferral } from "@/lib/server/referralService";

export async function POST(request: Request) {
  const token = bearerToken(request);
  if (!token) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (!hasServiceRole()) {
    // Sin service_role no hay atribución posible; no es un error del
    // usuario, así que respondemos 200 con applied:false.
    return NextResponse.json({ applied: false, reason: "unavailable" });
  }

  const user = await verifySupabaseToken(token);
  if (!user) {
    return NextResponse.json({ error: "Sesión no válida." }, { status: 401 });
  }

  let body: { code?: string };
  try {
    body = (await request.json()) as { code?: string };
  } catch {
    return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  }
  if (!body.code) {
    return NextResponse.json({ applied: false, reason: "unknown" });
  }

  try {
    const result = await attributeReferral(user.id, body.code);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[referral/attribute] Error:", error);
    return NextResponse.json(
      { error: "No se pudo registrar la atribución." },
      { status: 500 },
    );
  }
}
