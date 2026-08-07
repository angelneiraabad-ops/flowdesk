// ============================================================
// Marca y difusión: el pie «Hecho con FlowDesk» de los documentos
// generados, pensado como mecanismo de crecimiento (sección 5.1
// del contexto).
// ============================================================

import type { Subscription } from "@/types";

/**
 * ¿Debe llevar este documento el pie promocional?
 * Conectado al estado REAL de suscripción del usuario: los planes
 * de pago lo retiran. Hoy nadie es "pro" (Stripe llega en una
 * sesión próxima y su webhook escribirá subscription.plan), así
 * que en la práctica siempre se muestra — pero el interruptor ya
 * es el de verdad.
 */
export function shouldShowPromoFooter(
  subscription: Subscription | null,
): boolean {
  return subscription?.plan !== "pro";
}

/**
 * URL pública de la aplicación para los enlaces de los documentos.
 * Se configura en producción (NEXT_PUBLIC_APP_URL, ver .env.example);
 * sin configurar, el enlace apunta a la raíz del propio despliegue.
 */
export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "/";
}
