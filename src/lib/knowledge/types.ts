// ============================================================
// Tipos de la capa de conocimiento (compartidos por el núcleo
// universal y los módulos de profundidad por gremio).
// ============================================================

import type { AutomationLevel } from "@/types";

/** Un hecho del sector que el modelo debe usar tal cual (no inventar). */
export interface GuildFact {
  id: string;
  /** Área a la que pertenece: "facturacion", "mutuas", "impagos"… */
  topic: string;
  fact: string;
}

/**
 * Un flujo de trabajo del gremio (o del núcleo universal), materia
 * prima de las fases. La redacción es de cara al usuario: el
 * generador demo la muestra tal cual.
 */
export interface GuildWorkflow {
  id: string;
  name: string;
  description: string;
  typicalTasks: string[];
  automationLevel: AutomationLevel;
  /**
   * Condición del perfil para incluir el flujo; si falta, entra
   * siempre. "insurers" = trata con mutuas/aseguradoras,
   * "team" = tiene equipo, "budgets" = maneja presupuestos.
   */
  onlyIf?: "insurers" | "team" | "budgets";
}

/** Un tipo de servicio del gremio, con su tarifa habitual. */
export interface GuildService {
  id: string;
  name: string;
  /** Tarifa en céntimos. En los módulos de ejemplo, sin verificar. */
  defaultPriceCents: number;
}

/** Reglas de facturación (impuestos, numeración). */
export interface GuildInvoicingRules {
  /** Tipo de impuesto a aplicar en % (0 = exento). */
  taxRatePercent: number;
  /** Nota legal que debe aparecer en la factura. */
  taxNote: string;
  /** Prefijo de la numeración correlativa (p. ej. "FD"). */
  numberPrefix: string;
  /**
   * País cuya normativa siguen estas reglas. Si el usuario opera en
   * otro país, mandan los valores del preset de su país (la exención
   * española del módulo de fisioterapia no aplica en Perú).
   */
  country?: "PE" | "ES";
}

/** La base de conocimiento activa para un usuario. */
export interface GuildKnowledge {
  id: string;
  name: string;
  /**
   * "module"    → módulo de profundidad de un gremio concreto.
   * "universal" → núcleo universal (sin datos sectoriales).
   */
  depth: "module" | "universal";
  /** true mientras los datos sean de ejemplo sin verificar. */
  isPlaceholder: boolean;
  description: string;
  facts: GuildFact[];
  workflows: GuildWorkflow[];
  services: GuildService[];
  invoicing: GuildInvoicingRules;
}
