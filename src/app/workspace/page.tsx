"use client";

// ============================================================
// Workspace: la pantalla principal tras el onboarding.
//
// Carga el estado guardado (Supabase o modo invitado, según haya
// configuración), pide el plan al motor si aún no existe, y
// mantiene el progreso del usuario. Las reglas del progreso viven
// en src/lib/progress.ts; la persistencia en src/lib/storage.ts.
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type {
  PhasePlan,
  PhaseStatus,
  PlanProgress,
  UserProfile,
  WorkPhase,
} from "@/types";
import {
  clearProfile,
  clearWorkspace,
  loadState,
  savePlan,
  saveProgress,
} from "@/lib/storage";
import { getCurrentUser, isAuthEnabled, signOut, type AuthUser } from "@/lib/auth";
import {
  computePlanStats,
  createInitialProgress,
  getPhaseProgress,
  setPhaseStatus,
  toggleTask,
} from "@/lib/progress";
import { PhaseCard } from "@/components/workspace/PhaseCard";
import { ProgressOverview } from "@/components/workspace/ProgressOverview";

type Status = "loading" | "ready" | "error";

export default function WorkspacePage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [plan, setPlan] = useState<PhasePlan | null>(null);
  const [progress, setProgress] = useState<PlanProgress | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const fetchPlan = useCallback(async (userProfile: UserProfile) => {
    setStatus("loading");
    try {
      const response = await fetch("/api/generate-phases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userProfile),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const freshPlan = (await response.json()) as PhasePlan;
      const freshProgress = createInitialProgress(freshPlan);

      setPlan(freshPlan);
      setProgress(freshProgress);
      setStatus("ready");

      // Persistir no debe tumbar la pantalla: si falla, se registra
      // y el usuario sigue trabajando con el plan en memoria.
      try {
        await savePlan(freshPlan);
        await saveProgress(freshProgress);
      } catch (saveError) {
        console.error("[workspace] Error guardando el plan:", saveError);
      }
    } catch (error) {
      console.error("[workspace] Error generando fases:", error);
      setStatus("error");
    }
  }, []);

  // Al entrar: comprobar sesión (si las cuentas están activas),
  // restaurar lo guardado y, si falta el plan, pedirlo al motor.
  useEffect(() => {
    async function restore() {
      if (isAuthEnabled()) {
        const currentUser = await getCurrentUser();
        if (!currentUser) {
          router.replace("/login");
          return;
        }
        setUser(currentUser);
      }

      try {
        const stored = await loadState();
        if (!stored.profile) {
          router.replace("/onboarding");
          return;
        }
        setProfile(stored.profile);

        if (stored.plan) {
          setPlan(stored.plan);
          setProgress(stored.progress ?? createInitialProgress(stored.plan));
          setStatus("ready");
        } else {
          void fetchPlan(stored.profile);
        }
      } catch (error) {
        console.error("[workspace] Error cargando el estado:", error);
        setStatus("error");
      }
    }
    void restore();
  }, [router, fetchPlan]);

  // --- Acciones del usuario sobre el plan ---------------------

  function persistProgress(next: PlanProgress) {
    setProgress(next);
    // Guardado en segundo plano: la interfaz responde al instante.
    saveProgress(next).catch((error) =>
      console.error("[workspace] Error guardando el progreso:", error),
    );
  }

  function handleToggleTask(phase: WorkPhase, taskIndex: number) {
    if (!progress) return;
    persistProgress(toggleTask(progress, phase, taskIndex));
  }

  function handleSetPhaseStatus(phase: WorkPhase, phaseStatus: PhaseStatus) {
    if (!progress) return;
    persistProgress(setPhaseStatus(progress, phase, phaseStatus));
  }

  function regeneratePlan() {
    if (!profile) return;
    const accepted = window.confirm(
      "Regenerar las fases crea un plan nuevo y reinicia tu progreso. ¿Seguimos?",
    );
    if (!accepted) return;
    setProgress(null);
    void clearWorkspace()
      .catch((error) =>
        console.error("[workspace] Error limpiando el plan:", error),
      )
      .then(() => fetchPlan(profile));
  }

  function redoOnboarding() {
    void Promise.all([clearProfile(), clearWorkspace()])
      .catch((error) =>
        console.error("[workspace] Error borrando el perfil:", error),
      )
      .then(() => router.push("/onboarding"));
  }

  function handleSignOut() {
    void signOut().then(() => router.push("/"));
  }

  if (!profile && status === "loading") {
    // Comprobando sesión y cargando estado: pantalla de espera breve.
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
      </main>
    );
  }

  if (!profile) return null; // redirigiendo

  return (
    <main className="flex-1">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-display text-lg font-bold text-brand-deep">
            FlowDesk<span className="text-accent">.</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={regeneratePlan}
              className="rounded-full border border-line px-4 py-2 font-semibold text-brand-deep transition hover:border-brand"
            >
              Regenerar fases
            </button>
            <button
              type="button"
              onClick={redoOnboarding}
              className="rounded-full border border-line px-4 py-2 font-semibold text-muted transition hover:text-ink"
            >
              Rehacer cuestionario
            </button>
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-muted sm:inline">{user.email}</span>
                <Link
                  href="/referidos"
                  className="rounded-full border border-line px-4 py-2 font-semibold text-brand-deep transition hover:border-brand"
                >
                  Invitar
                </Link>
                <Link
                  href="/suscripcion"
                  className="rounded-full border border-line px-4 py-2 font-semibold text-brand-deep transition hover:border-brand"
                >
                  Suscripción
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full border border-line px-4 py-2 font-semibold text-muted transition hover:text-ink"
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        {/* Resumen del perfil */}
        <div className="flex flex-wrap gap-2 text-sm">
          <Chip>{profile.profession}</Chip>
          <Chip>{billingLabel(profile.billingModel)}</Chip>
          <Chip>
            {profile.teamSituation === "solo"
              ? "En solitario"
              : `Equipo de ${profile.teamSize ?? "?"}`}
          </Chip>
        </div>

        <h1 className="font-display mt-6 text-3xl font-bold text-ink">
          Tus fases de trabajo
        </h1>

        {status === "loading" && (
          <div className="mt-10 rounded-2xl border border-line bg-surface p-10 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
            <p className="mt-4 font-semibold text-ink">
              Diseñando tus fases de trabajo…
            </p>
            <p className="mt-1 text-sm text-muted">
              Combinando tu perfil con el conocimiento de tu gremio.
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="mt-10 rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="font-semibold text-ink">
              No hemos podido cargar tu espacio de trabajo.
            </p>
            <button
              type="button"
              onClick={() => void fetchPlan(profile)}
              className="mt-4 rounded-full bg-brand px-6 py-2.5 font-semibold text-white transition hover:bg-brand-deep"
            >
              Volver a intentarlo
            </button>
          </div>
        )}

        {status === "ready" && plan && progress && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">
                Gremio:{" "}
                <span className="font-semibold text-ink">{plan.guildName}</span>
              </span>
              {plan.guildDepth === "universal" && (
                <span className="rounded-full bg-line px-3 py-1 text-xs font-semibold text-muted">
                  Núcleo universal
                </span>
              )}
              {plan.generatedBy === "demo" ? (
                <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                  Modo demo — sin clave de IA configurada
                </span>
              ) : (
                <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
                  Generado con IA
                  {plan.aiInfo && ` · ${plan.aiInfo.provider}/${plan.aiInfo.model}`}
                </span>
              )}
            </div>

            <p className="mt-5 max-w-2xl rounded-2xl bg-brand-soft px-5 py-4 text-brand-deep">
              {plan.summary}
            </p>

            <ProgressOverview stats={computePlanStats(plan, progress)} />

            {/* Primera automatización real de la capa 1 */}
            <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Preparar factura
                  </h2>
                  <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                    La app prepara, tú apruebas
                  </span>
                </div>
                <p className="mt-1 max-w-xl text-sm text-muted">
                  Elige el servicio realizado y FlowDesk te deja la factura
                  completa lista para revisar, aprobar e imprimir.
                </p>
              </div>
              <Link
                href="/facturas"
                className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white transition hover:bg-brand-deep"
              >
                Ir a facturas
              </Link>
            </section>

            <p className="mt-8 text-sm text-muted">
              Marca los pasos según los vayas haciendo: las fases se actualizan
              solas.
            </p>

            <ol className="mt-4">
              {plan.phases.map((phase) => (
                <PhaseCard
                  key={phase.id}
                  phase={phase}
                  progress={getPhaseProgress(progress, phase.id)}
                  onToggleTask={(taskIndex) => handleToggleTask(phase, taskIndex)}
                  onSetStatus={(phaseStatus) =>
                    handleSetPhaseStatus(phase, phaseStatus)
                  }
                />
              ))}
            </ol>
          </>
        )}
      </div>
    </main>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-line bg-surface px-3 py-1 font-semibold capitalize text-muted">
      {children}
    </span>
  );
}

function billingLabel(model: UserProfile["billingModel"]): string {
  return {
    "por-sesion": "Cobro por sesión",
    "por-proyecto": "Cobro por proyecto",
    "cuota-mensual": "Cuota mensual",
    mixto: "Cobro mixto",
  }[model];
}
