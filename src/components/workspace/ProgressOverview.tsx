import type { PlanStats } from "@/lib/progress";

// Tarjeta de avance general del plan: barra, porcentaje y resumen.
// Al llegar al 100 % cambia al ámbar y celebra (sin confeti, somos
// gente tranquila).
export function ProgressOverview({ stats }: { stats: PlanStats }) {
  const isComplete = stats.percent === 100;

  return (
    <section className="mt-8 rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">Tu avance</h2>
          <p className="mt-1 text-sm text-muted">
            {stats.donePhases} de {stats.totalPhases} fases completadas ·{" "}
            {stats.doneTasks} de {stats.totalTasks} pasos hechos
          </p>
        </div>
        <p
          className={`font-display text-4xl font-bold transition-colors duration-500 ${
            isComplete ? "text-accent" : "text-brand"
          }`}
        >
          {stats.percent}%
        </p>
      </div>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-line">
        <div
          className={`h-3 rounded-full transition-all duration-500 ${
            isComplete ? "bg-accent" : "bg-brand"
          }`}
          style={{ width: `${stats.percent}%` }}
        />
      </div>

      {isComplete && (
        <p className="animate-check-pop mt-4 rounded-xl bg-accent/10 px-4 py-3 text-sm font-semibold text-accent">
          ✓ Todo al día. Semana despejada: vuelve a lo tuyo.
        </p>
      )}
    </section>
  );
}
