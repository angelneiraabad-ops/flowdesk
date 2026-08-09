"use client";

// ============================================================
// Mi suscripción: estado del plan y alta en los planes de pago
// (modo prueba). El pago real ocurre en la pasarela; al volver,
// el webhook habrá escrito la columna subscription y esta pantalla
// (y el pie promocional de los documentos) reaccionan solos.
// ============================================================

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Subscription } from "@/types";
import { loadState } from "@/lib/storage";
import { getAccessToken, getCurrentUser, isAuthEnabled } from "@/lib/auth";
import { PAID_PLANS, type PaidPlanId } from "@/lib/pricing";
import { formatMoney } from "@/lib/country";

export default function SubscriptionPage() {
  const router = useRouter();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [paymentsReady, setPaymentsReady] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [busyPlan, setBusyPlan] = useState<PaidPlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const stored = await loadState();
    setSubscription(stored.subscription);
  }

  useEffect(() => {
    async function restore() {
      if (!isAuthEnabled()) {
        setReady(true); // sin Supabase se muestra el aviso de invitado
        return;
      }
      const user = await getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      await refresh();
      // ¿Está la pasarela configurada? (decide si los botones actúan)
      const response = await fetch("/api/checkout");
      const data = (await response.json()) as { configured?: boolean };
      setPaymentsReady(Boolean(data.configured));
      setReady(true);
    }
    void restore().catch((restoreError) => {
      console.error("[suscripcion] Error cargando:", restoreError);
      setError("No se pudo cargar tu suscripción. Recarga la página.");
      setReady(true);
    });
  }, [router]);

  async function subscribe(planId: PaidPlanId) {
    setError(null);
    setBusyPlan(planId);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Inicia sesión para suscribirte.");
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId }),
      });
      const data = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };
      if (!response.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? `HTTP ${response.status}`);
      }
      // A la pasarela (modo prueba). back_url nos devuelve aquí.
      window.location.assign(data.checkoutUrl);
    } catch (subscribeError) {
      setError(
        subscribeError instanceof Error
          ? subscribeError.message
          : "No se pudo iniciar el pago.",
      );
      setBusyPlan(null);
    }
  }

  if (!ready) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
      </main>
    );
  }

  const isPro = subscription?.plan === "pro";

  return (
    <main className="flex-1">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-display text-lg font-bold text-brand-deep">
            FlowDesk<span className="text-accent">.</span>
          </Link>
          <Link
            href="/workspace"
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink"
          >
            ← Volver al panel
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="font-display text-3xl font-bold text-ink">
          Mi suscripción
        </h1>

        {!isAuthEnabled() ? (
          <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-muted">
            Las suscripciones necesitan cuentas activadas (Supabase). En modo
            invitado no hay nada que gestionar aquí.
          </p>
        ) : (
          <>
            {/* Estado actual */}
            <section
              className={`mt-6 rounded-2xl border p-6 ${
                isPro ? "border-brand bg-brand-soft" : "border-line bg-surface"
              }`}
            >
              <p className="text-sm font-semibold text-muted">Plan actual</p>
              <p className="font-display mt-1 text-2xl font-bold text-ink">
                {isPro
                  ? `Pro — ${subscription?.planId ?? "plan de pago"}`
                  : "Gratuito"}
              </p>
              {isPro ? (
                <p className="mt-2 text-sm text-brand-deep">
                  Gracias por apoyar FlowDesk. Tus documentos ya no llevan el
                  pie promocional. (Estado en la pasarela:{" "}
                  {subscription?.status ?? "—"}; la baja se gestiona desde tu
                  cuenta de Mercado Pago.)
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  Con un plan de pago, tus facturas y documentos dejan de llevar
                  el pie «Hecho con FlowDesk».
                </p>
              )}
              <button
                type="button"
                onClick={() => void refresh()}
                className="mt-4 rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink"
              >
                Actualizar estado
              </button>
              <p className="mt-2 text-xs text-muted">
                ¿Acabas de pagar? La confirmación del webhook puede tardar unos
                segundos: pulsa «Actualizar estado».
              </p>
            </section>

            {/* Planes disponibles */}
            {!isPro && (
              <section className="mt-8">
                <h2 className="font-display text-lg font-bold text-ink">
                  Planes (modo prueba — no se cobra dinero real)
                </h2>
                {paymentsReady === false && (
                  <p className="mt-3 rounded-xl bg-accent/15 px-4 py-3 text-sm font-semibold text-accent">
                    La pasarela de pagos aún no está configurada: los botones
                    mostrarán un aviso. (Ver README → Pagos para crear las
                    credenciales de prueba de Mercado Pago.)
                  </p>
                )}
                {error && (
                  <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {error}
                  </p>
                )}
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {PAID_PLANS.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-col rounded-2xl border border-line bg-surface p-6"
                    >
                      <h3 className="font-display text-lg font-bold text-ink">
                        {plan.name}
                      </h3>
                      <p className="mt-2">
                        <span className="font-display text-3xl font-bold text-ink">
                          {formatMoney(plan.amountCents, plan.currency)}
                        </span>
                        <span className="text-muted">/mes</span>
                      </p>
                      <p className="mt-1 flex-1 text-sm text-muted">
                        {plan.audience}
                      </p>
                      <button
                        type="button"
                        onClick={() => void subscribe(plan.id)}
                        disabled={busyPlan !== null}
                        className="mt-5 rounded-full bg-brand px-6 py-2.5 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-40"
                      >
                        {busyPlan === plan.id
                          ? "Abriendo pago…"
                          : "Suscribirme (prueba)"}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
