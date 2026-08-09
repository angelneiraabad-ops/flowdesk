// ============================================================
// GET  /api/checkout → ¿está configurada la pasarela? (para la UI)
// POST /api/checkout → crea la suscripción de prueba y devuelve
//                      la URL de pago de la pasarela.
//
// El POST verifica la sesión de Supabase EN EL SERVIDOR (con el
// token que envía el navegador): no nos fiamos de un userId que
// diga el cliente. Aplica los créditos por referido disponibles
// como meses gratis (descuento real diferido).
// ============================================================

import { NextResponse } from "next/server";
import { getPaidPlan } from "@/lib/pricing";
import { computeCreditedCheckout } from "@/lib/referral";
import {
  createSubscriptionCheckout,
  isPaymentsConfigured,
} from "@/lib/payments/paymentsClient";
import {
  bearerToken,
  hasServiceRole,
  verifySupabaseToken,
} from "@/lib/server/supabaseAdmin";
import { reserveCreditsForCheckout } from "@/lib/server/referralService";

export async function GET() {
  return NextResponse.json({ configured: isPaymentsConfigured() });
}

export async function POST(request: Request) {
  // 1. Usuario autenticado (token de Supabase → verificado server-side).
  const token = bearerToken(request);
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
    // 4. Créditos por referido → meses gratis (si hay service_role).
    //    Se reservan aquí y se consumen al activarse la suscripción.
    let freeMonths = 0;
    if (hasServiceRole()) {
      freeMonths = await reserveCreditsForCheckout(user.id);
    }
    const { startDate } = computeCreditedCheckout(freeMonths);

    const { checkoutUrl } = await createSubscriptionCheckout({
      planId: plan.id,
      userId: user.id,
      payerEmail: user.email,
      startDate: freeMonths > 0 ? startDate : undefined,
    });
    return NextResponse.json({ checkoutUrl, freeMonths });
  } catch (error) {
    console.error("[checkout] Error creando la suscripción:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago. Vuelve a intentarlo." },
      { status: 502 },
    );
  }
}
