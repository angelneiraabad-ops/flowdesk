// ============================================================
// Planes de pago de FlowDesk — ÚNICA fuente de verdad de precios.
//
// La consumen la página de precios de la landing y el checkout de
// la capa de pagos: lo que se muestra y lo que se cobra no pueden
// divergir. Cifras ORIENTATIVAS para el mercado peruano (sección 5
// del contexto); importes en céntimos de sol (PEN).
// ============================================================

import type { CurrencyCode } from "@/lib/country";

export type PaidPlanId = "individual" | "empresa";

export interface PaidPlan {
  id: PaidPlanId;
  name: string;
  /** Importe mensual en céntimos. */
  amountCents: number;
  currency: CurrencyCode;
  audience: string;
  features: string[];
}

export const PAID_PLANS: PaidPlan[] = [
  {
    id: "individual",
    name: "Individual",
    amountCents: 3900, // S/ 39/mes (~10 USD: SaaS de entrada en Perú)
    currency: "PEN",
    audience: "Para autónomos que trabajan en solitario.",
    features: [
      "Fases de trabajo diseñadas a tu medida",
      "Facturas y presupuestos automáticos",
      "Recordatorios de cobro escalonados",
    ],
  },
  {
    id: "empresa",
    name: "Empresa",
    amountCents: 14900, // S/ 149/mes (~38 USD: pyme con equipo)
    currency: "PEN",
    audience: "Para pymes con todo el equipo integrado.",
    features: [
      "Equipo completo sin coste por miembro",
      "Resumen mensual de todo el negocio",
      "Soporte prioritario",
    ],
  },
];

/**
 * Complemento por empleado del plan Individual (informativo en la
 * landing; el cobro por asientos llegará con el modo real).
 */
export const PER_EMPLOYEE_ADDON_CENTS = 2500; // +S/ 25/empleado/mes

export function getPaidPlan(planId: string): PaidPlan | null {
  return PAID_PLANS.find((plan) => plan.id === planId) ?? null;
}
