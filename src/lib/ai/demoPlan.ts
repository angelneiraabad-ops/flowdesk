// ============================================================
// Generador DEMO de fases de trabajo (sin IA).
//
// PLACEHOLDER: simula al motor cuando no hay clave de API. Es
// determinista y genérico: construye las fases desde los flujos de
// la base de conocimiento activa (módulo de gremio o núcleo
// universal), filtrando por el perfil del usuario. Así un
// fisioterapeuta ve fases de clínica y un fotógrafo ve fases
// suyas, sin texto de otro gremio.
// ============================================================

import type { PhasePlan, UserProfile, WorkPhase } from "@/types";
import type { GuildKnowledge, GuildWorkflow } from "@/lib/knowledge";

export function buildDemoPlan(
  profile: UserProfile,
  knowledge: GuildKnowledge,
): PhasePlan {
  const phases: WorkPhase[] = knowledge.workflows
    .filter((workflow) => matchesProfile(workflow, profile))
    .map((workflow, index) => ({
      id: workflow.id,
      order: index + 1,
      title: workflow.name,
      description: workflow.description,
      tasks: [...workflow.typicalTasks],
      automationLevel: workflow.automationLevel,
    }));

  return {
    guildId: knowledge.id,
    guildName: knowledge.name,
    guildDepth: knowledge.depth,
    generatedBy: "demo",
    summary: buildSummary(profile, knowledge),
    phases,
  };
}

/** ¿Aplica este flujo al perfil del usuario? */
function matchesProfile(
  workflow: GuildWorkflow,
  profile: UserProfile,
): boolean {
  switch (workflow.onlyIf) {
    case "insurers":
      return (
        profile.recipients.includes("mutuas") ||
        profile.recipients.includes("aseguradoras") ||
        profile.documents.includes("partes")
      );
    case "team":
      return profile.teamSituation === "equipo";
    case "budgets":
      return profile.documents.includes("presupuestos");
    default:
      return true;
  }
}

function buildSummary(profile: UserProfile, knowledge: GuildKnowledge): string {
  const billingLabels: Record<UserProfile["billingModel"], string> = {
    "por-sesion": "por sesión",
    "por-proyecto": "por proyecto o trabajo cerrado",
    "cuota-mensual": "por cuota mensual",
    mixto: "combinando varias formas de cobro",
  };

  const base =
    `Este plan está pensado para un profesional de ${knowledge.name.toLowerCase()} ` +
    `que cobra ${billingLabels[profile.billingModel]}` +
    (profile.teamSituation === "equipo"
      ? ` y coordina un equipo de ${profile.teamSize ?? "varias"} personas.`
      : ".");

  // Honestidad del núcleo universal: sin módulo de gremio, se dice.
  return knowledge.depth === "universal"
    ? `${base} Tu gremio aún no tiene módulo de profundidad: estas fases usan el núcleo universal de FlowDesk, y lo específico de tu sector se marca como pendiente de verificar.`
    : base;
}
