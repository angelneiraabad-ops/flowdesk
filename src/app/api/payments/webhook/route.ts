// ============================================================
// POST /api/payments/webhook — aviso de la pasarela de pagos.
//
// Flujo de confianza:
//  1. (Opcional) valida la firma del aviso si hay secreto (MP la
//     envía en x-signature).
//  2. NUNCA se fía del cuerpo: re-consulta la suscripción a la API
//     de la pasarela (fuente de verdad) vía paymentsClient.
//  3. Escribe la columna `subscription` de user_state con la clave
//     service_role de Supabase — SOLO servidor, jamás NEXT_PUBLIC_,
//     jamás en git. Es la única pieza con permiso para escribir en
//     la fila de cualquier usuario (RLS sigue protegiendo el resto).
// ============================================================

import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { Subscription } from "@/types";
import {
  fetchGatewaySubscription,
  isPaymentsConfigured,
} from "@/lib/payments/paymentsClient";
import { upsertUserState } from "@/lib/server/supabaseAdmin";
import { processPaidConversion } from "@/lib/server/referralService";

export async function POST(request: Request) {
  if (!isPaymentsConfigured()) {
    return NextResponse.json(
      { error: "Pasarela no configurada." },
      { status: 503 },
    );
  }

  // Mercado Pago puede mandar el id en el cuerpo o en la query.
  const url = new URL(request.url);
  let body: { type?: string; data?: { id?: string } } = {};
  const rawBody = await request.text();
  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    // cuerpo vacío o no-JSON: seguimos con la query
  }
  const dataId = body.data?.id ?? url.searchParams.get("data.id") ?? "";
  const type =
    body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "";

  // Firma (si configuraste MP_WEBHOOK_SECRET en la pasarela y aquí).
  if (process.env.MP_WEBHOOK_SECRET) {
    const valid = verifyMpSignature(request, String(dataId));
    if (!valid) {
      return NextResponse.json({ error: "Firma no válida." }, { status: 401 });
    }
  }

  // Solo nos interesan las suscripciones (preapproval).
  if (!dataId || !String(type).toLowerCase().includes("preapproval")) {
    return NextResponse.json({ ignored: true });
  }

  try {
    // Fuente de verdad: la API de la pasarela, no el aviso.
    const gateway = await fetchGatewaySubscription(String(dataId));
    if (!gateway.userId) {
      console.warn("[webhook] Suscripción sin external_reference:", dataId);
      return NextResponse.json({ ignored: true });
    }

    const authorized = gateway.status === "authorized";
    const subscription: Subscription = {
      plan: authorized ? "pro" : "free",
      planId: gateway.planId ?? undefined,
      provider: "mercadopago",
      status: gateway.status,
      externalId: gateway.externalId,
      grant: "payment",
    };

    await upsertUserState(gateway.userId, { subscription });

    // Al activarse el pago: acreditar a quien lo trajo (o sumar al
    // contador del código de creador) y consumir los créditos que
    // aplicó en el checkout. Idempotente.
    if (authorized) {
      await processPaidConversion(gateway.userId);
    }

    console.log(
      `[webhook] subscription ${gateway.status} → plan ${subscription.plan} (user ${gateway.userId})`,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[webhook] Error procesando el aviso:", error);
    // 500 → la pasarela reintentará el aviso más tarde.
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

/**
 * Valida la firma x-signature de Mercado Pago:
 *   x-signature: "ts=<epoch>,v1=<hmac>"
 *   manifest:    "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
 *   v1 = HMAC-SHA256(secreto, manifest) en hexadecimal
 */
function verifyMpSignature(request: Request, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  const signature = request.headers.get("x-signature") ?? "";
  const requestId = request.headers.get("x-request-id") ?? "";
  if (!secret || !signature) return false;

  const parts = Object.fromEntries(
    signature.split(",").map((part) => part.trim().split("=") as [string, string]),
  );
  const ts = parts.ts;
  const hash = parts.v1;
  if (!ts || !hash) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(hash));
  } catch {
    return false; // longitudes distintas
  }
}
