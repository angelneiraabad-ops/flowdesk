// ============================================================
// GET  /api/checkout → ¿está configurada la pasarela? (para la UI)
// POST /api/checkout → crea la suscripción de prueba y devuelve
//                      la URL de pago de la pasarela.
//
// El POST verifica la sesión de Supabase EN EL SERVIDOR (con el
// token que envía el navegador): no nos fiamos de un userId que
// diga el cliente.
// ============================================================

import { NextResponse } from "next/server";
import { getPaidPlan } from "@/lib/pricing";
import {
  createSubscriptionCheckout,
  isPaymentsConfigured,
} from "@/lib/payments/paymentsClient";

export async function GET() {
  return NextResponse.json({ configured: isPaymentsConfigured() });
}

export async function POST(request: Request) {
  // 1. Usuario autenticado (token de Supabase → verificado server-side).
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json(
      { error: "Inicia sesión para suscribirte." },
      { status: 401 },
    );
  }
  const user = await verifySupabaseToken(token);
  if (!user) {
    return NextResponse.json(
      { error: "Sesión no válida o caducada. Vuelve a iniciar sesión." },
      { status: 401 },
    );
  }

  // 2. Plan válido (de la fuente única de precios).
  let body: { planId?: string };
  try {
    body = (await request.json()) as { planId?: string };
  } catch {
    return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  }
  const plan = getPaidPlan(body.planId ?? "");
  if (!plan) {
    return NextResponse.json({ error: "Plan desconocido." }, { status: 400 });
  }

  // 3. Pasarela configurada.
  if (!isPaymentsConfigured()) {
    return NextResponse.json(
      {
        error:
          "La pasarela de pagos aún no está configurada (modo demo). Ver README → Pagos.",
      },
      { status: 503 },
    );
  }

  try {
    const { checkoutUrl } = await createSubscriptionCheckout({
      planId: plan.id,
      userId: user.id,
      payerEmail: user.email,
    });
    return NextResponse.json({ checkoutUrl });
  } catch (error) {
    console.error("[checkout] Error creando la suscripción:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago. Vuelve a intentarlo." },
      { status: 502 },
    );
  }
}

/** Valida el token contra Supabase Auth y devuelve el usuario real. */
async function verifySupabaseToken(
  token: string,
): Promise<{ id: string; email: string } | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;

  const data = (await response.json()) as { id?: string; email?: string };
  return data.id ? { id: data.id, email: data.email ?? "" } : null;
}
