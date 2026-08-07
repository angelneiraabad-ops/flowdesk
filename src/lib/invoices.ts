// ============================================================
// Aritmética y construcción de facturas — funciones puras.
//
// Regla permanente (sección 3 del contexto): TODO cálculo con
// importes se hace aquí, en céntimos enteros, de forma
// determinista y testeable. El modelo de IA solo redacta textos
// alrededor (el concepto); jamás calcula ni escribe un número.
// ============================================================

import type { Invoice, InvoiceLine, UserSettings } from "@/types";
import type {
  GuildInvoicingRules,
  GuildKnowledge,
  GuildService,
} from "@/lib/knowledge";

/** Catálogo y reglas con los que se factura de verdad. */
export interface InvoicingConfig {
  /** Tarifas del módulo del gremio + las definidas por el usuario. */
  services: GuildService[];
  invoicing: GuildInvoicingRules;
}

/**
 * Mezcla el conocimiento activo con la configuración del usuario:
 * sus tarifas se suman al catálogo del módulo (si lo hay), y su
 * tipo de IVA, si lo fijó, manda sobre el del gremio/núcleo.
 */
export function resolveInvoicingConfig(
  knowledge: GuildKnowledge,
  settings: UserSettings,
): InvoicingConfig {
  const userServices: GuildService[] = settings.services.map((service) => ({
    id: `user-${service.id}`,
    name: service.name,
    defaultPriceCents: service.priceCents,
  }));

  const invoicing: GuildInvoicingRules =
    settings.taxRatePercent !== null
      ? {
          ...knowledge.invoicing,
          taxRatePercent: settings.taxRatePercent,
          taxNote: `IVA al ${settings.taxRatePercent} % (configurado por ti — verifica el tipo aplicable a tu actividad).`,
        }
      : knowledge.invoicing;

  return {
    services: [...userServices, ...knowledge.services],
    invoicing,
  };
}

export interface InvoiceDraftInput {
  config: InvoicingConfig;
  clientName: string;
  /** Servicio del catálogo efectivo, o null si es concepto libre. */
  serviceId: string | null;
  /** Concepto redactado (obligatorio si no hay serviceId). */
  customConcept?: string;
  quantity: number;
  /** Precio unitario en céntimos; si falta, la tarifa del servicio. */
  unitPriceCents?: number;
  /** Facturas ya existentes, para la numeración correlativa. */
  existingInvoices: Invoice[];
  /** Fecha de emisión; por defecto, hoy. */
  issueDate?: Date;
}

/** Construye el borrador completo de una factura. Solo código. */
export function buildInvoiceDraft(input: InvoiceDraftInput): Invoice {
  const service =
    input.serviceId != null
      ? (input.config.services.find((s) => s.id === input.serviceId) ?? null)
      : null;

  const concept =
    service?.name ?? input.customConcept?.trim() ?? "Servicio profesional";
  const unitPriceCents = Math.max(
    0,
    Math.round(input.unitPriceCents ?? service?.defaultPriceCents ?? 0),
  );
  const quantity = Math.max(1, Math.round(input.quantity));

  const line: InvoiceLine = {
    concept,
    quantity,
    unitPriceCents,
    totalCents: quantity * unitPriceCents,
  };

  const subtotalCents = line.totalCents;
  const taxRatePercent = input.config.invoicing.taxRatePercent;
  const taxCents = Math.round((subtotalCents * taxRatePercent) / 100);
  const issueDate = input.issueDate ?? new Date();

  return {
    id: crypto.randomUUID(),
    number: nextInvoiceNumber(
      input.existingInvoices,
      input.config.invoicing.numberPrefix,
      issueDate,
    ),
    issueDate: issueDate.toISOString().slice(0, 10),
    clientName: input.clientName.trim(),
    lines: [line],
    subtotalCents,
    taxRatePercent,
    taxCents,
    totalCents: subtotalCents + taxCents,
    taxNote: input.config.invoicing.taxNote,
    status: "borrador",
    createdAt: new Date().toISOString(),
  };
}

/**
 * Numeración correlativa por año: PREFIJO-AAAA-0001, 0002…
 * Se calcula a partir de las facturas existentes; al aprobar se
 * vuelve a calcular para garantizar que no hay saltos ni choques.
 */
export function nextInvoiceNumber(
  existing: Invoice[],
  prefix: string,
  date: Date,
): string {
  const year = date.getFullYear();
  const yearPrefix = `${prefix}-${year}-`;
  const highest = existing
    .filter((invoice) => invoice.number.startsWith(yearPrefix))
    .reduce((max, invoice) => {
      const sequence = Number(invoice.number.slice(yearPrefix.length));
      return Number.isFinite(sequence) && sequence > max ? sequence : max;
    }, 0);
  return `${yearPrefix}${String(highest + 1).padStart(4, "0")}`;
}

/** Formatea céntimos como euros en castellano: 4500 → "45,00 €". */
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
