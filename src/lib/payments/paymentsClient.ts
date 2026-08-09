// ============================================================
// paymentsClient — LA ÚNICA puerta de FlowDesk hacia pasarelas
// de pago (mismo patrón que el aiClient con los modelos de IA).
//
//  · Proveedor elegido por variables de entorno; nada de nombres
//    de pasarela repartidos por el código.
//  · Primera implementación: Mercado Pago (el negocio opera desde
//    Perú y Stripe no acepta cuentas peruanas), por REST.
//  · TODO en modo prueba: MP_ACCESS_TOKEN debe ser la credencial
//    de PRUEBA hasta que exista cuenta verificada (ver README).
//
// Nadie más en el código debe llamar a la API de una pasarela.
// Este módulo es SOLO de servidor (usa claves secretas): no
// importarlo desde componentes de cliente.
// ============================================================

import { getPaidPlan, type PaidPlanId } from "@/lib/pricing";
import { appUrl } from "@/lib/branding";

export type PaymentsProvider = "mercadopago";

const SUPPORTED_PROVIDERS: PaymentsProvider[] = ["mercadopago"];

interface ProviderConfig {
  provider: PaymentsProvider;
  accessToken: string;
}

function resolveProvider(): ProviderConfig | null {
  const provider = (process.env.PAYMENTS_PROVIDER ??
    "mercadopago") as PaymentsProvider;
  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new Error(
      `Pasarela de pagos no soportada: "${provider}". Impleméntala en src/lib/payments/paymentsClient.ts.`,
    );
  }
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) return null;
  return { provider, accessToken };
}

/** ¿Hay pasarela configurada? Sin credenciales, los pagos se apagan. */
export function isPaymentsConfigured(): boolean {
  return resolveProvider() !== null;
}

// --- Crear la suscripción (checkout) -------------------------

export interface CheckoutInput {
  planId: PaidPlanId;
  userId: string;
  payerEmail: string;
  /**
   * Fecha en que empieza a cobrarse. Si es futura (créditos por
   * referido → meses gratis), la pasarela no cobra hasta entonces.
   */
  startDate?: Date;
}

export async function createSubscriptionCheckout(
  input: CheckoutInput,
): Promise<{ checkoutUrl: string }> {
  const config = resolveProvider();
  if (!config) {
    throw new Error("La pasarela de pagos no está configurada (.env).");
  }
  switch (config.provider) {
    case "mercadopago":
      return mpCreatePreapproval(config.accessToken, input);
  }
}

// --- Consultar una suscripción en la pasarela ----------------
// El webhook NUNCA se fía del cuerpo del aviso: re-consulta aquí
// (la API de la pasarela es la fuente de verdad).

export interface GatewaySubscription {
  externalId: string;
  /** Estado en la pasarela: "authorized", "cancelled", "paused"… */
  status: string;
  userId: string | null;
  planId: string | null;
}

export async function fetchGatewaySubscription(
  externalId: string,
): Promise<GatewaySubscription> {
  const config = resolveProvider();
  if (!config) {
    throw new Error("La pasarela de pagos no está configurada (.env).");
  }
  switch (config.provider) {
    case "mercadopago":
      return mpFetchPreapproval(config.accessToken, externalId);
  }
}

// --- Implementación: Mercado Pago (REST) ---------------------
// Suscripciones = "preapproval" en la API de Mercado Pago.

interface MpPreapproval {
  id?: string;
  status?: string;
  init_point?: string;
  sandbox_init_point?: string;
  external_reference?: string;
}

async function mpCreatePreapproval(
  accessToken: string,
  input: CheckoutInput,
): Promise<{ checkoutUrl: string }> {
  const plan = getPaidPlan(input.planId);
  if (!plan) throw new Error(`Plan desconocido: "${input.planId}".`);

  const backUrl = appUrl();
  if (!backUrl.startsWith("http")) {
    throw new Error(
      "Configura NEXT_PUBLIC_APP_URL (URL absoluta) para poder volver del pago.",
    );
  }

  const response = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reason: `FlowDesk — Plan ${plan.name}`,
      // Vincula la suscripción con nuestro usuario y plan; el webhook
      // lo recupera de aquí. Formato: "<userId>|<planId>".
      external_reference: `${input.userId}|${plan.id}`,
      payer_email: input.payerEmail,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        // La API de MP usa unidades con decimales, no céntimos.
        transaction_amount: plan.amountCents / 100,
        currency_id: plan.currency,
        // ═══ PUNTO REAL DEL DESCUENTO POR CRÉDITOS ═══
        // Si hay meses de crédito, el cobro empieza en una fecha
        // futura: la pasarela no cobra hasta entonces. Es el único
        // sitio donde el crédito se vuelve dinero real; el cálculo
        // de cuántos meses está en computeCreditedCheckout().
        ...(input.startDate && input.startDate.getTime() > Date.now()
          ? { start_date: input.startDate.toISOString() }
          : {}),
      },
      back_url: `${backUrl}/suscripcion`,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Mercado Pago respondió HTTP ${response.status}. ${detail.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as MpPreapproval;
  const checkoutUrl = data.init_point ?? data.sandbox_init_point;
  if (!checkoutUrl) {
    throw new Error("Mercado Pago no devolvió la URL de pago.");
  }
  return { checkoutUrl };
}

async function mpFetchPreapproval(
  accessToken: string,
  externalId: string,
): Promise<GatewaySubscription> {
  const response = await fetch(
    `https://api.mercadopago.com/preapproval/${encodeURIComponent(externalId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Mercado Pago respondió HTTP ${response.status}. ${detail.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as MpPreapproval;
  const [userId, planId] = (data.external_reference ?? "").split("|");
  return {
    externalId: data.id ?? externalId,
    status: data.status ?? "unknown",
    userId: userId || null,
    planId: planId || null,
  };
}
