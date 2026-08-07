"use client";

import type { PhaseProgress, PhaseStatus, WorkPhase } from "@/types";
import { phasePercent } from "@/lib/progress";

// Etiqueta y color de cada nivel de automatización, en lenguaje
// del usuario (nada de jerga: "automática" → "se hace sola").
const automationStyles = {
  automatica: { label: "Se hace sola", classes: "bg-brand-soft text-brand-deep" },
  asistida: { label: "Tú apruebas", classes: "bg-accent/15 text-accent" },
  manual: { label: "La organizas tú", classes: "bg-line text-muted" },
} as const;

// Cómo se ve la tarjeta según el estado de la fase.
const cardStyles: Record<PhaseStatus, string> = {
  pendiente: "border-line bg-surface",
  "en-curso": "border-brand bg-surface shadow-sm",
  completada: "border-line bg-surface opacity-60 hover:opacity-100",
};

export function PhaseCard({
  phase,
  progress,
  onToggleTask,
  onSetStatus,
}: {
  phase: WorkPhase;
  progress: PhaseProgress;
  /** El usuario marcó/desmarcó el paso taskIndex. */
  onToggleTask: (taskIndex: number) => void;
  /** El usuario cambió el estado de la fase con el botón de acción. */
  onSetStatus: (status: PhaseStatus) => void;
}) {
  const automation = automationStyles[phase.automationLevel];
  const isDone = progress.status === "completada";
  const isActive = progress.status === "en-curso";
  const percent = phasePercent(phase, progress);

  return (
    <li className="relative flex gap-5">
      {/* Número de fase sobre la línea del recorrido; al completar,
          el número se sustituye por un check. */}
      <div className="flex flex-col items-center">
        <span
          className={`font-display z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold transition-colors duration-300 ${
            isDone || isActive
              ? "bg-brand text-white"
              : "border border-line bg-surface text-muted"
          }`}
        >
          {isDone ? <span className="animate-check-pop">✓</span> : phase.order}
        </span>
        <span className="w-px flex-1 bg-line" aria-hidden />
      </div>

      <div
        className={`mb-6 flex-1 rounded-2xl border p-6 transition-all duration-300 ${cardStyles[progress.status]}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-ink">
            {phase.title}
          </h3>
          <div className="flex items-center gap-2">
            {isActive && (
              <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
                En curso
              </span>
            )}
            {isDone && (
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
                Completada
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${automation.classes}`}
            >
              {automation.label}
            </span>
          </div>
        </div>

        <p className="mt-2 text-muted">{phase.description}</p>

        {phase.tasks.length > 0 && (
          <ul className="mt-4 space-y-1">
            {phase.tasks.map((task, index) => (
              <TaskRow
                key={task}
                task={task}
                checked={progress.completedTasks.includes(index)}
                onToggle={() => onToggleTask(index)}
              />
            ))}
          </ul>
        )}

        {/* Pie: progreso de la fase + botón de acción según estado */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          {phase.tasks.length > 0 ? (
            <div className="flex flex-1 items-center gap-3">
              <div className="h-1.5 max-w-44 flex-1 rounded-full bg-line">
                <div
                  className="h-1.5 rounded-full bg-brand transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-muted">
                {progress.completedTasks.length}/{phase.tasks.length} pasos
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted">
              Esta fase no tiene pasos: márcala cuando la tengas al día.
            </span>
          )}

          {progress.status === "pendiente" && (
            <ActionButton kind="outline" onClick={() => onSetStatus("en-curso")}>
              Empezar fase
            </ActionButton>
          )}
          {isActive && (
            <ActionButton kind="solid" onClick={() => onSetStatus("completada")}>
              Marcar completada
            </ActionButton>
          )}
          {isDone && (
            <ActionButton kind="ghost" onClick={() => onSetStatus("en-curso")}>
              Reabrir
            </ActionButton>
          )}
        </div>
      </div>
    </li>
  );
}

function TaskRow({
  task,
  checked,
  onToggle,
}: {
  task: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        className="group flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-background"
      >
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors duration-200 ${
            checked
              ? "border-brand bg-brand text-white"
              : "border-line bg-surface text-transparent group-hover:border-brand/50"
          }`}
        >
          {checked ? <span className="animate-check-pop">✓</span> : "✓"}
        </span>
        <span
          className={`transition-colors duration-200 ${
            checked
              ? "text-muted line-through decoration-brand/40"
              : "text-ink"
          }`}
        >
          {task}
        </span>
      </button>
    </li>
  );
}

function ActionButton({
  kind,
  onClick,
  children,
}: {
  kind: "solid" | "outline" | "ghost";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const styles = {
    solid: "bg-brand text-white hover:bg-brand-deep",
    outline: "border border-line bg-surface text-brand-deep hover:border-brand",
    ghost: "text-muted hover:text-ink",
  }[kind];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-xs font-semibold transition ${styles}`}
    >
      {children}
    </button>
  );
}
