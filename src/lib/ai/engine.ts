// ============================================================
// El motor de FlowDesk: dado un perfil de usuario, produce su
// plan de fases de trabajo personalizado.
//
// Ruta normal:   perfil + conocimiento del gremio → modelo de IA
//                (tarea "reasoning"), con blindaje:
//                  · el prompt prohíbe inventar datos del gremio
//                  · la salida se valida en código antes de usarse
//                  · si el JSON es inválido → UN reintento correctivo
// Ruta demo:     sin clave (o si la IA falla dos veces) → generador
//                determinista. Al usuario nunca le llega nada roto.
// ============================================================

import type { PhasePlan, UserProfile, WorkPhase } from "@/types";
import { callModel, isAiConfigured, type AiMessage } from "@/lib/ai/aiClient";
import { buildJsonRetryPrompt, buildPhasesPrompt } from "@/lib/ai/prompts";
import { buildDemoPlan } from "@/lib/ai/demoPlan";
import { getGuildKnowledge } from "@/lib/knowledge";

export async function generateWorkPhases(
  profile: UserProfile,
): Promise<PhasePlan> {
  const knowledge = getGuildKnowledge(profile.profession);

  if (!isAiConfigured("reasoning")) {
    return buildDemoPlan(profile, knowledge);
  }

  try {
    const { system, user } = buildPhasesPrompt(profile, knowledge);
    const messages: AiMessage[] = [{ role: "user", content: user }];

    // Diseñar fases es trabajo de razonamiento → tarea "reasoning".
    let response = await callModel("reasoning", messages, { system });
    let parsed: ParsedPlan;

    try {
      parsed = parseModelPlan(response.text);
    } catch (validationError) {
      // Reintento correctivo: se le muestra al modelo su respuesta y
      // el motivo del rechazo, y se le pide solo el JSON corregido.
      console.warn(
        "[engine] Respuesta inválida del modelo; reintento correctivo:",
        validationError instanceof Error
          ? validationError.message
          : validationError,
      );
      response = await callModel(
        "reasoning",
        [
          ...messages,
          { role: "assistant", content: response.text },
          { role: "user", content: buildJsonRetryPrompt(validationError) },
        ],
        { system },
      );
      parsed = parseModelPlan(response.text);
    }

    return {
      guildId: knowledge.id,
      guildName: knowledge.name,
      guildDepth: knowledge.depth,
      generatedBy: "ia",
      aiInfo: { provider: response.provider, model: response.model },
      summary: parsed.summary,
      phases: parsed.phases,
    };
  } catch (error) {
    // Si la IA falla (red, límites del free tier, JSON irrecuperable…),
    // el prototipo no se cae: plan demo, marcado como tal.
    console.error("[engine] Fallo del modelo de IA, usando plan demo:", error);
    return buildDemoPlan(profile, knowledge);
  }
}

interface ParsedPlan {
  summary: string;
  phases: WorkPhase[];
}

/**
 * Aísla el bloque JSON de la respuesta. Gemini y Groq tienden a
 * envolverlo en ```json … ``` o a añadir alguna frase alrededor
 * (Claude suele devolverlo limpio): cortamos del primer "{" al
 * último "}" para tolerar ambos estilos sin ser permisivos con el
 * contenido, que se valida después campo a campo.
 */
function extractJsonBlock(raw: string): string {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("La respuesta no contiene ningún bloque JSON.");
  }
  return raw.slice(start, end + 1);
}

/**
 * Valida en código la salida del modelo antes de usarla. Si algo
 * no cuadra, lanza un Error con el motivo (que alimenta el
 * reintento correctivo). Nunca se muestra al usuario contenido
 * que no haya pasado por aquí.
 */
function parseModelPlan(raw: string): ParsedPlan {
  const data = JSON.parse(extractJsonBlock(raw)) as {
    summary?: unknown;
    phases?: unknown;
  };

  if (typeof data.summary !== "string" || data.summary.trim() === "") {
    throw new Error('Falta el campo "summary" (texto no vacío).');
  }
  if (!Array.isArray(data.phases) || data.phases.length === 0) {
    throw new Error('Falta el campo "phases" (lista con al menos una fase).');
  }

  const phases: WorkPhase[] = data.phases.map((phase, index) => {
    const p = phase as Partial<WorkPhase>;
    if (typeof p.title !== "string" || p.title.trim() === "") {
      throw new Error(`La fase ${index + 1} no tiene "title".`);
    }
    if (typeof p.description !== "string" || p.description.trim() === "") {
      throw new Error(`La fase ${index + 1} no tiene "description".`);
    }
    return {
      id: typeof p.id === "string" && p.id.trim() !== "" ? p.id : `fase-${index + 1}`,
      order: index + 1, // el orden lo fija la posición en la lista
      title: p.title,
      description: p.description,
      tasks: Array.isArray(p.tasks)
        ? p.tasks.filter((task) => typeof task === "string")
        : [],
      automationLevel:
        p.automationLevel === "automatica" ||
        p.automationLevel === "asistida" ||
        p.automationLevel === "manual"
          ? p.automationLevel
          : "asistida",
    };
  });

  return { summary: data.summary, phases };
}
