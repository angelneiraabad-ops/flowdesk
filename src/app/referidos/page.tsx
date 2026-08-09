"use client";

// ============================================================
// Panel de referidos: el usuario ve su código, su enlace para
// compartir, a quién ha traído (anonimizado) y sus créditos.
// Todo se lee de su propia fila (vía /api/referral/ensure, que
// además crea el código la primera vez).
// ============================================================

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Referral } from "@/types";
import { getAccessToken, getCurrentUser, isAuthEnabled } from "@/lib/auth";
import { buildReferralLink } from "@/lib/referral";

type Status = "loading" | "ready" | "unavailable" | "guest";

export default function ReferralsPage() {
  const router = useRouter();
  const [referral, setReferral] = useState<Referral | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      if (!isAuthEnabled()) {
        setStatus("guest");
        return;
      }
      const user = await getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const token = await getAccessToken();
      const response = await fetch("/api/referral/ensure", {
        method: "POST",
        headers: { Authorization: `Bearer ${token ?? ""}` },
      });
      if (response.status === 503) {
        setStatus("unavailable"); // falta service_role
        return;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as { referral: Referral };
      setReferral(data.referral);
      setStatus("ready");
    }
    void load().catch((error) => {
      console.error("[referidos] Error:", error);
      setStatus("unavailable");
    });
  }, [router]);

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    (typeof window !== "undefined" ? window.location.origin : "");
  const link = referral ? buildReferralLink(appUrl, referral.code) : "";

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin portapapeles (permisos): el usuario copia a mano.
    }
  }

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
          Invita y gana meses gratis
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Comparte tu enlace. Cuando alguien se registra con él y pasa a un plan
          de pago, ganas un mes de crédito, acumulable, que se aplica solo en tu
          próxima renovación.
        </p>

        {status === "loading" && (
          <div className="mt-10 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
          </div>
        )}

        {status === "guest" && (
          <p className="mt-8 rounded-2xl border border-line bg-surface p-6 text-muted">
            Los referidos necesitan cuentas activadas (Supabase). En modo
            invitado no hay código que compartir.
          </p>
        )}

        {status === "unavailable" && (
          <p className="mt-8 rounded-2xl border border-line bg-surface p-6 text-muted">
            Los referidos aún no están activos en este entorno (falta la clave de
            servicio de Supabase). Ver README → Referidos.
          </p>
        )}

        {status === "ready" && referral && (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {/* Créditos */}
              <div className="rounded-2xl border border-line bg-surface p-6">
                <p className="text-sm font-semibold text-muted">
                  Créditos disponibles
                </p>
                <p className="font-display mt-1 text-4xl font-bold text-brand">
                  {referral.credits}
                  <span className="ml-2 text-lg text-muted">
                    {referral.credits === 1 ? "mes" : "meses"}
                  </span>
                </p>
                {(referral.pendingCredits ?? 0) > 0 && (
                  <p className="mt-2 text-xs text-muted">
                    ({referral.pendingCredits} reservado
                    {referral.pendingCredits === 1 ? "" : "s"} para tu suscripción
                    en curso)
                  </p>
                )}
              </div>

              {/* Personas traídas */}
              <div className="rounded-2xl border border-line bg-surface p-6">
                <p className="text-sm font-semibold text-muted">Has traído</p>
                <p className="font-display mt-1 text-4xl font-bold text-ink">
                  {referral.referrals.length}
                  <span className="ml-2 text-lg text-muted">
                    {referral.referrals.length === 1 ? "persona" : "personas"}
                  </span>
                </p>
                <p className="mt-2 text-xs text-muted">
                  {referral.referrals.filter((r) => r.status === "pago").length}{" "}
                  con plan de pago
                </p>
              </div>
            </div>

            {/* Código y enlace */}
            <section className="mt-6 rounded-2xl border border-line bg-surface p-6">
              <p className="text-sm font-semibold text-muted">Tu código</p>
              <p className="font-display mt-1 text-2xl font-bold tracking-widest text-ink">
                {referral.code}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  readOnly
                  value={link}
                  className="flex-1 rounded-xl border border-line bg-background px-4 py-3 text-sm text-muted outline-none"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
                >
                  {copied ? "¡Copiado!" : "Copiar enlace"}
                </button>
              </div>
            </section>

            {/* Lista de referidos */}
            {referral.referrals.length > 0 && (
              <section className="mt-6">
                <h2 className="font-display text-lg font-bold text-ink">
                  Tus referidos
                </h2>
                <ul className="mt-3 space-y-2">
                  {[...referral.referrals]
                    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
                    .map((entry) => (
                      <li
                        key={entry.ref}
                        className="flex items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 text-sm"
                      >
                        <span className="text-muted">
                          Referido{" "}
                          <span className="font-mono text-ink">{entry.ref}</span>{" "}
                          · {entry.joinedAt.slice(0, 10)}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            entry.status === "pago"
                              ? "bg-brand-soft text-brand-deep"
                              : "bg-line text-muted"
                          }`}
                        >
                          {entry.status === "pago" ? "Pagó ✓" : "Registrado"}
                        </span>
                      </li>
                    ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
