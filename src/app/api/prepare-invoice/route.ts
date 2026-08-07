// ============================================================
// POST /api/prepare-invoice
// Prepara el borrador completo de una factura (capa 1).
//
// Reparto estricto de papeles:
//   · CÓDIGO (src/lib/invoices.ts): importes, impuestos, numeración.
//   · IA (tarea "frequent", opcional): solo pulir la redacción del
//     concepto cuando el usuario describe el trabajo con texto
//     libre. Si no hay clave o falla, plantilla determinista.
// ============================================================

import { NextResponse } from "next/server";
import type { Invoice, UserSettings } from "@/types";
import { EMPTY_SETTINGS } from "@/types";
import { buildInvoiceDraft, resolveInvoicingConfig } from "@/lib/invoices";
import { getGuildKnowledge } from "@/lib/knowledge";
import { callModel, isAiConfigured } from "@/lib/ai/aiClient";

interface PrepareInvoiceBody {
  profession?: string;
  clientName?: string;
  serviceId?: string | null;
  customConcept?: string;
  quantity?: number;
  unitPriceCents?: number;
  existingInvoices?: Invoice[];
  /** Configuración del usuario: sus tarifas y su tipo de IVA. */
  settings?: UserSettings;
}

export async function POST(request: Request) {
  let body: PrepareInvoiceBody;
  try {
    body = (await request.json()) as PrepareInvoiceBody;
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const clientName = body.clientName?.trim();
  if (!clientName) {
    return NextResponse.json(
      { error: "Falta el nombre del cliente." },
      { status: 400 },
    );
  }

  const serviceId =
    typeof body.serviceId === "string" && body.serviceId !== ""
      ? body.serviceId
      : null;
  const customConcept = body.customConcept?.trim() ?? "";
  if (!serviceId && !customConcept) {
    return NextResponse.json(
      { error: "Elige un servicio o describe el trabajo realizado." },
      { status: 400 },
    );
  }

  const knowledge = getGuildKnowledge(body.profession ?? "");
  // Catálogo y reglas efectivos: tarifas del usuario + módulo del
  // gremio (o núcleo universal); su IVA configurado tiene prioridad.
  const config = resolveInvoicingConfig(knowledge, body.settings ?? EMPTY_SETTINGS);

  // El concepto: nombre del servicio del catálogo, o el texto libre
  // (pulido por la IA si está disponible — nunca los números).
  let concept = customConcept;
  let conceptBy: { provider: string; model: string } | null = null;
  if (!serviceId && isAiConfigured("frequent")) {
    const polished = await polishConcept(customConcept);
    if (polished) {
      concept = polished.text;
      conceptBy = { provider: polished.provider, model: polished.model };
    }
  }

  const invoice = buildInvoiceDraft({
    config,
    clientName,
    serviceId,
    customConcept: concept,
    quantity: body.quantity ?? 1,
    unitPriceCents: body.unitPriceCents,
    existingInvoices: Array.isArray(body.existingInvoices)
      ? body.existingInvoices
      : [],
  });

  return NextResponse.json({ invoice, conceptBy });
}

/**
 * Pide al modelo "frequent" una redacción profesional del concepto.
 * Validación en código: una sola línea razonable o se descarta y se
 * usa el texto original del usuario. Cualquier fallo → null (la
 * factura sale igual, sin IA).
 */
async function polishConcept(
  description: string,
): Promise<{ text: string; provider: string; model: string } | null> {
  try {
    const response = await callModel(
      "frequent",
      [{ role: "user", content: description }],
      {
        system: `Redactas conceptos de factura en castellano para un profesional sanitario.
Reglas estrictas:
- Devuelve UNA sola línea, profesional y clara (máximo 120 caracteres).
- No inventes datos. No añadas importes, precios, cantidades ni fechas que no estén en la descripción.
- Sin comillas, sin punto final, sin explicaciones: devuelve solo el texto del concepto.`,
        maxTokens: 200,
      },
    );

    const text = response.text
      .trim()
      .split("\n")[0]
      .replace(/^["'«]+|["'»]+$/g, "")
      .trim();

    if (!text || text.length > 160) return null;
    return { text, provider: response.provider, model: response.model };
  } catch (error) {
    console.warn("[prepare-invoice] Pulido de concepto sin IA:", error);
    return null;
  }
}
