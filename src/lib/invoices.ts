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
import { getCountryPreset, type CurrencyCode } from "@/lib/country";

/** Catálogo y reglas con los que se factura de verdad. */
export interface InvoicingConfig {
  /** Tarifas del módulo del gremio + las definidas por el usuario. */
  services: GuildService[];
  invoicing: Pick<GuildInvoicingRules, "taxRatePercent" | "taxNote" | "numberPrefix">;
  /** Nombre del impuesto según el país ("IGV" en Perú, "IVA" en España). */
  taxName: string;
  currency: CurrencyCode;
}

/**
 * Mezcla país, gremio y configuración del usuario. Precedencia del
 * tipo impositivo:
 *   1. El que fijó el usuario en «Mis tarifas» (si lo fijó).
 *   2. Las reglas del módulo del gremio, SOLO si son de su país.
 *   3. El impuesto por defecto del país (IGV 18 % en Perú, IVA 21 %
 *      en España).
 */
export function resolveInvoicingConfig(
  knowledge: GuildKnowledge,
  settings: UserSettings,
): InvoicingConfig {
  const preset = getCountryPreset(settings.country);

  const userServices: GuildService[] = settings.services.map((service) => ({
    id: `user-${service.id}`,
    name: service.name,
    defaultPriceCents: service.priceCents,
  }));

  let taxRatePercent: number;
  let taxNote: string;
  if (settings.taxRatePercent !== null) {
    taxRatePercent = settings.taxRatePercent;
    taxNote = `${preset.tax.name} al ${taxRatePercent} % (configurado por ti — verifica el tipo aplicable a tu actividad).`;
  } else if (knowledge.invoicing.country === preset.code) {
    taxRatePercent = knowledge.invoicing.taxRatePercent;
    taxNote = knowledge.invoicing.taxNote;
  } else {
    taxRatePercent = preset.tax.defaultRatePercent;
    taxNote = `${preset.tax.name} al ${taxRatePercent} % — verifica el tipo aplicable a tu actividad (pendiente de verificar).`;
  }

  return {
    services: [...userServices, ...knowledge.services],
    invoicing: {
      taxRatePercent,
      taxNote,
      numberPrefix: knowledge.invoicing.numberPrefix,
    },
    taxName: preset.tax.name,
    currency: preset.currency.code,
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
    taxName: input.config.taxName,
    currency: input.config.currency,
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

/**
 * Moneda de una factura, con respaldo para las anteriores a la
 * localización (se emitieron en euros).
 */
export function invoiceCurrency(invoice: Invoice): CurrencyCode {
  return invoice.currency ?? "EUR";
}

/** Nombre del impuesto de una factura ("IVA" en las antiguas). */
export function invoiceTaxName(invoice: Invoice): string {
  return invoice.taxName ?? "IVA";
}
