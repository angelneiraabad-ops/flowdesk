// ============================================================
// Tipos compartidos de FlowDesk.
// Un solo lugar para las formas de datos que cruzan capas
// (onboarding → API → motor de IA → workspace).
// ============================================================

/** Cómo cobra el profesional (pregunta 2 del onboarding). */
export type BillingModel = "por-sesion" | "por-proyecto" | "cuota-mensual" | "mixto";

/** Con qué frecuencia factura. */
export type BillingFrequency = "al-momento" | "semanal" | "mensual";

/** Si trabaja en solitario o con equipo (pregunta 4). */
export type TeamSituation = "solo" | "equipo";

/**
 * Perfil del usuario: las respuestas del cuestionario de onboarding
 * (sección 4 del contexto). Determina qué gremio se activa y cómo
 * el motor personaliza las fases de trabajo.
 */
export interface UserProfile {
  /** Profesión u oficio → determina la base de conocimiento del gremio. */
  profession: string;
  billingModel: BillingModel;
  billingFrequency: BillingFrequency;
  /** Documentos que maneja: "facturas", "presupuestos", "partes", "recibos"… */
  documents: string[];
  /** Ante quién los presenta: "clientes", "mutuas", "aseguradoras", "empresas"… */
  recipients: string[];
  teamSituation: TeamSituation;
  /** Solo relevante si teamSituation === "equipo". */
  teamSize: number | null;
  /** Volumen aproximado de clientes/pacientes al mes (cualitativo). */
  monthlyVolume: "bajo" | "medio" | "alto";
}

/** Cuánto puede hacer FlowDesk en una fase sin intervención del usuario. */
export type AutomationLevel = "automatica" | "asistida" | "manual";

/** Una fase de trabajo diseñada por el motor para un usuario concreto. */
export interface WorkPhase {
  id: string;
  /** Posición en el flujo de trabajo (1 = primera). */
  order: number;
  title: string;
  description: string;
  /** Tareas concretas que FlowDesk gestiona dentro de la fase. */
  tasks: string[];
  automationLevel: AutomationLevel;
}

/** Estado de una fase dentro del panel del usuario. */
export type PhaseStatus = "pendiente" | "en-curso" | "completada";

/** Progreso de una fase: su estado y qué pasos están hechos. */
export interface PhaseProgress {
  status: PhaseStatus;
  /** Índices (base 0) de las tareas de la fase marcadas como hechas. */
  completedTasks: number[];
}

/** Progreso de todo el plan, indexado por id de fase. */
export type PlanProgress = Record<string, PhaseProgress>;

// --- Facturas -----------------------------------------------
// Regla permanente: los importes se guardan y calculan SIEMPRE en
// céntimos enteros y la aritmética vive en src/lib/invoices.ts
// (funciones puras). El modelo de IA nunca toca un número.

/** Línea de una factura. */
export interface InvoiceLine {
  /** Descripción del servicio prestado. */
  concept: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
}

/** Una factura del usuario (en borrador o aprobada). */
export interface Invoice {
  id: string;
  /** Numeración correlativa por año, p. ej. "FD-2026-0003". */
  number: string;
  /** Fecha de emisión (ISO, yyyy-mm-dd). */
  issueDate: string;
  clientName: string;
  lines: InvoiceLine[];
  subtotalCents: number;
  /** Tipo impositivo aplicado en % (0 si exento). */
  taxRatePercent: number;
  taxCents: number;
  totalCents: number;
  /** Nombre del impuesto ("IGV", "IVA"…); ausente = "IVA" (facturas antiguas). */
  taxName?: string;
  /** Moneda de la factura; ausente = "EUR" (facturas antiguas). */
  currency?: "PEN" | "EUR";
  /** Nota legal sobre el impuesto (viene de la base de conocimiento). */
  taxNote: string;
  status: "borrador" | "aprobada";
  /** PLACEHOLDER capa 2: envío al cliente simulado, sin email real. */
  sentSimulated?: boolean;
  createdAt: string;
}

// --- Configuración del usuario ------------------------------

/** Una tarifa definida por el usuario en «Mis tarifas». */
export interface UserService {
  id: string;
  name: string;
  priceCents: number;
}

/** Configuración propia del usuario (país, tarifas, impuestos). */
export interface UserSettings {
  /** País de operación; null = el predeterminado (Perú). */
  country: "PE" | "ES" | null;
  services: UserService[];
  /** Tipo de impuesto elegido por el usuario; null = el de su país/gremio. */
  taxRatePercent: number | null;
}

/** Configuración vacía para usuarios que aún no tocaron nada. */
export const EMPTY_SETTINGS: UserSettings = {
  country: null,
  services: [],
  taxRatePercent: null,
};

/**
 * Estado de suscripción del usuario. Hoy todo el mundo es "free";
 * cuando exista Stripe (modo test primero), su webhook escribirá
 * este campo en user_state y los beneficios de pago (p. ej. retirar
 * el pie promocional) se activarán solos.
 */
export interface Subscription {
  plan: "free" | "pro";
  /** Plan de pago concreto ("individual", "empresa"). */
  planId?: string;
  /** Pasarela que gestionó la suscripción ("mercadopago"). */
  provider?: string;
  /** Estado en la pasarela ("authorized", "cancelled"…). */
  status?: string;
  /** Id de la suscripción en la pasarela, para consultas y auditoría. */
  externalId?: string;
  /**
   * Cómo se obtuvo el acceso pro:
   *   "payment"  → suscripción de pago normal.
   *   "lifetime" → concedido por un código de creador vitalicio
   *                (gratis y permanente, sin pasarela).
   */
  grant?: "payment" | "lifetime";
}

// --- Referidos -----------------------------------------------

/** Una persona que traje: se guarda anonimizada (sin su email). */
export interface ReferralEntry {
  /** Identificador opaco y corto (no es el id real del usuario). */
  ref: string;
  /** Cuándo se registró con mi enlace (ISO). */
  joinedAt: string;
  /** "registrado" al darse de alta; "pago" cuando pasa a plan de pago. */
  status: "registrado" | "pago";
}

/** Datos de referido de un usuario (columna `referral` de user_state). */
export interface Referral {
  /** Mi código único para compartir. */
  code: string;
  /** Id del usuario que me trajo; null si llegué por mi cuenta. Inmutable. */
  referredBy: string | null;
  /** Código concreto con el que me registré (puede ser de creador). */
  referredByCode: string | null;
  /** Meses de crédito acumulados por traer gente que ha pagado. */
  credits: number;
  /** Personas que he traído (anonimizadas). */
  referrals: ReferralEntry[];
  /** Guarda interna: mi conversión a pago ya acreditó a quien me trajo. */
  creditedReferrer?: boolean;
  /** Créditos reservados para el checkout en curso (se consumen al activarse). */
  pendingCredits?: number;
}

/** Resultado completo del motor: el plan de fases personalizado. */
export interface PhasePlan {
  guildId: string;
  guildName: string;
  /** "module" = módulo de profundidad; "universal" = núcleo universal. */
  guildDepth?: "module" | "universal";
  /** "ia" si lo generó el modelo; "demo" si salió del generador determinista. */
  generatedBy: "ia" | "demo";
  /** Qué proveedor/modelo lo generó (solo cuando generatedBy === "ia"). */
  aiInfo?: { provider: string; model: string };
  /** Breve explicación personalizada de por qué el plan es así. */
  summary: string;
  phases: WorkPhase[];
}
