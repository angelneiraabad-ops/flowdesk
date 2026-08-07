// ============================================================
// Reglas del progreso del plan, como funciones puras.
//
// Toda la lógica de "qué pasa cuando marco algo" vive aquí,
// separada de la interfaz: la página solo llama a estas funciones
// y pinta el resultado. Las reglas:
//   - Marcar un paso de una fase pendiente la pone "en curso".
//   - Marcar el último paso completa la fase.
//   - Desmarcar un paso de una fase completada la reabre.
//   - Completar una fase a mano marca todos sus pasos (para que
//     el progreso nunca mienta); reabrirla conserva lo marcado.
// ============================================================

import type {
  PhasePlan,
  PhaseProgress,
  PhaseStatus,
  PlanProgress,
  WorkPhase,
} from "@/types";

/** Progreso inicial de un plan recién generado: todo pendiente. */
export function createInitialProgress(plan: PhasePlan): PlanProgress {
  const progress: PlanProgress = {};
  for (const phase of plan.phases) {
    progress[phase.id] = { status: "pendiente", completedTasks: [] };
  }
  return progress;
}

/** Progreso de una fase, con valores seguros si aún no existe. */
export function getPhaseProgress(
  progress: PlanProgress,
  phaseId: string,
): PhaseProgress {
  return progress[phaseId] ?? { status: "pendiente", completedTasks: [] };
}

/** Marca o desmarca un paso de una fase y aplica las reglas de estado. */
export function toggleTask(
  progress: PlanProgress,
  phase: WorkPhase,
  taskIndex: number,
): PlanProgress {
  const current = getPhaseProgress(progress, phase.id);
  const wasDone = current.completedTasks.includes(taskIndex);

  const completedTasks = wasDone
    ? current.completedTasks.filter((i) => i !== taskIndex)
    : [...current.completedTasks, taskIndex].sort((a, b) => a - b);

  let status: PhaseStatus = current.status;
  if (!wasDone && completedTasks.length === phase.tasks.length) {
    status = "completada"; // era el último paso pendiente
  } else if (!wasDone && status === "pendiente") {
    status = "en-curso"; // primera actividad en la fase
  } else if (wasDone && status === "completada") {
    status = "en-curso"; // desmarcar reabre la fase
  }

  return { ...progress, [phase.id]: { status, completedTasks } };
}

/** Cambia el estado de una fase desde su botón de acción. */
export function setPhaseStatus(
  progress: PlanProgress,
  phase: WorkPhase,
  status: PhaseStatus,
): PlanProgress {
  const current = getPhaseProgress(progress, phase.id);
  const completedTasks =
    status === "completada"
      ? phase.tasks.map((_, index) => index)
      : current.completedTasks;

  return { ...progress, [phase.id]: { status, completedTasks } };
}

/** Porcentaje (0-100) de pasos hechos de una fase concreta. */
export function phasePercent(
  phase: WorkPhase,
  progress: PhaseProgress,
): number {
  if (phase.tasks.length === 0) {
    return progress.status === "completada" ? 100 : 0;
  }
  return Math.round((progress.completedTasks.length / phase.tasks.length) * 100);
}

/** Resumen global del plan para la tarjeta de avance. */
export interface PlanStats {
  totalPhases: number;
  donePhases: number;
  totalTasks: number;
  doneTasks: number;
  /** 0-100, entero. Solo llega a 100 cuando TODO está hecho. */
  percent: number;
}

export function computePlanStats(
  plan: PhasePlan,
  progress: PlanProgress,
): PlanStats {
  let totalUnits = 0;
  let doneUnits = 0;
  let totalTasks = 0;
  let doneTasks = 0;
  let donePhases = 0;

  for (const phase of plan.phases) {
    const phaseProgress = getPhaseProgress(progress, phase.id);
    if (phaseProgress.status === "completada") donePhases += 1;

    if (phase.tasks.length === 0) {
      // Una fase sin pasos cuenta como una unidad que se gana al completarla.
      totalUnits += 1;
      if (phaseProgress.status === "completada") doneUnits += 1;
    } else {
      const done = phaseProgress.completedTasks.filter(
        (i) => i >= 0 && i < phase.tasks.length,
      ).length;
      totalTasks += phase.tasks.length;
      doneTasks += done;
      totalUnits += phase.tasks.length;
      doneUnits += done;
    }
  }

  let percent = totalUnits === 0 ? 0 : Math.round((doneUnits / totalUnits) * 100);
  // No cantar victoria antes de tiempo: el 100 % exige todos los
  // pasos hechos Y todas las fases completadas (una fase reabierta
  // con sus pasos marcados no cuenta como plan terminado).
  if (percent === 100 && (doneUnits < totalUnits || donePhases < plan.phases.length)) {
    percent = 99;
  }

  return {
    totalPhases: plan.phases.length,
    donePhases,
    totalTasks,
    doneTasks,
    percent,
  };
}
