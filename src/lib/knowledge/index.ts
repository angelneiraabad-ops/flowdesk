// ============================================================
// Resolvedor de conocimiento: decide qué base usa cada usuario.
//
//   profesión con módulo de profundidad → su módulo (hoy: physio)
//   cualquier otra profesión            → núcleo universal
//
// Añadir un gremio nuevo = crear su archivo de módulo y sumarlo a
// DEPTH_MODULES. Más adelante, esta función será la puerta al
// sistema RAG real sin que el resto del código cambie.
// ============================================================

import type { GuildKnowledge } from "@/lib/knowledge/types";
import { physioKnowledge } from "@/lib/knowledge/physio";
import { buildUniversalKnowledge } from "@/lib/knowledge/universal";

export type * from "@/lib/knowledge/types";

/** Módulos de profundidad disponibles, por clave de profesión. */
const DEPTH_MODULES: Record<string, GuildKnowledge> = {
  fisioterapia: physioKnowledge,
};

export function getGuildKnowledge(profession: string): GuildKnowledge {
  const key = profession.trim().toLowerCase();
  return DEPTH_MODULES[key] ?? buildUniversalKnowledge(profession);
}
