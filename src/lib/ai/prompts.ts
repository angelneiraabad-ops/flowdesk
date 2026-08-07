// ============================================================
// Prompts del motor de FlowDesk.
//
// Aquí se aplica la "regla mental" de la sección 3 del contexto:
// el modelo razona, pero los hechos del gremio se le dan por
// delante (mini-RAG: hoy inyectamos la base de conocimiento
// entera en el contexto; mañana será una recuperación real).
// ============================================================

import type { UserProfile } from "@/types";
import type { GuildKnowledge } from "@/lib/knowledge";

export interface PhasesPrompt {
  system: string;
  user: string;
}

/**
 * Construye el prompt que pide al modelo diseñar las fases de
 * trabajo de un usuario concreto, anclado a los hechos del gremio.
 */
export function buildPhasesPrompt(
  profile: UserProfile,
  knowledge: GuildKnowledge,
): PhasesPrompt {
  const system = `Eres el motor de FlowDesk, una plataforma que automatiza el papeleo
administrativo y financiero de pequeños negocios y profesionales independientes.

Tu trabajo: diseñar y ordenar las FASES DE TRABAJO a medida de un usuario,
a partir de su perfil y del conocimiento verificado de su gremio.

Reglas obligatorias (anti-invención — cúmplelas TODAS):
- Los datos del gremio (tarifas, plazos, requisitos, formatos, normativa)
  salen EXCLUSIVAMENTE de los hechos que se te proporcionan más abajo. Si un
  dato que necesitas NO está en esos hechos, escribe literalmente
  "(pendiente de verificar)" en su lugar. NUNCA lo completes de memoria.
- PROHIBIDO escribir importes, precios, porcentajes o cualquier cálculo
  numérico que no aparezca literalmente en los hechos proporcionados. Los
  cálculos con dinero los hace el código de la aplicación, no tú.
- Selecciona y adapta los flujos del gremio al caso concreto del usuario:
  omite lo que no le aplique (p. ej., si no trata con mutuas, nada de partes).
- Entre 4 y 7 fases, ordenadas como se encadenan en su día a día.
- Cada fase indica su nivel de automatización:
  "automatica" (FlowDesk lo hace solo), "asistida" (FlowDesk prepara, el
  usuario aprueba) o "manual" (el usuario lo hace, FlowDesk solo organiza).
- Escribe en castellano, con tono cercano y claro, sin jerga técnica.

Responde ÚNICAMENTE con un JSON válido con esta forma exacta. Sin envoltura
markdown (nada de \`\`\`), sin comentarios, sin texto antes ni después del JSON:
{
  "summary": "1-3 frases explicando al usuario por qué su plan es así",
  "phases": [
    {
      "id": "identificador-corto",
      "order": 1,
      "title": "Título de la fase",
      "description": "Qué resuelve esta fase para este usuario",
      "tasks": ["tarea concreta", "otra tarea"],
      "automationLevel": "automatica" | "asistida" | "manual"
    }
  ]
}`;

  const user = `## Perfil del usuario (cuestionario de onboarding)
${JSON.stringify(profile, null, 2)}

## Conocimiento activo: ${knowledge.name}
${knowledge.isPlaceholder ? "(Atención: datos de ejemplo del prototipo)\n" : ""}${
    knowledge.depth === "universal"
      ? "IMPORTANTE: este usuario NO tiene módulo de profundidad de su gremio. Trabajas con el NÚCLEO UNIVERSAL: diseña fases correctas y útiles con las prácticas generales de abajo, adaptadas a su perfil, y marca como \"(pendiente de verificar)\" cualquier requisito específico de su sector. El plan debe sentirse completo y honesto, no incompleto.\n"
      : ""
  }
### Hechos verificados
${knowledge.facts.map((f) => `- [${f.topic}] ${f.fact}`).join("\n")}

### Flujos de trabajo típicos del gremio
${knowledge.workflows
  .map(
    (w) =>
      `- ${w.name}: ${w.description}\n  Tareas típicas: ${w.typicalTasks.join("; ")}`,
  )
  .join("\n")}

Diseña ahora las fases de trabajo de este usuario.`;

  return { system, user };
}

/**
 * Mensaje correctivo cuando la respuesta del modelo no supera la
 * validación de JSON: se le enseña el error y se le pide SOLO el
 * JSON corregido. Un único reintento; si vuelve a fallar, el motor
 * cae al modo demo.
 */
export function buildJsonRetryPrompt(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error);
  return `Tu respuesta anterior no superó la validación: ${detail}

Responde de nuevo ÚNICAMENTE con el JSON corregido, con la forma exacta
indicada en las instrucciones. Sin envoltura markdown, sin comentarios y
sin ningún texto fuera del JSON.`;
}
