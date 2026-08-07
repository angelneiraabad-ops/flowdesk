// ============================================================
// NÚCLEO UNIVERSAL: la base de conocimiento válida para CUALQUIER
// profesión sin módulo de profundidad propio.
//
// Contiene solo prácticas generales de administración (facturar,
// presupuestar, vigilar cobros, resumir el mes) — nada sectorial.
// La honestidad es parte del diseño: lo que dependa del sector se
// señala como «pendiente de verificar» hasta que exista el módulo
// de profundidad de ese gremio.
// ============================================================

import type { GuildKnowledge } from "@/lib/knowledge/types";

/** Construye el conocimiento del núcleo universal para una profesión. */
export function buildUniversalKnowledge(profession: string): GuildKnowledge {
  const displayName = capitalize(profession.trim()) || "Tu profesión";

  return {
    id: "universal",
    name: displayName,
    depth: "universal",
    isPlaceholder: false, // no hay datos sectoriales que verificar: es general a propósito
    description:
      `Profesional de ${displayName.toLowerCase()} usando el núcleo universal de FlowDesk: ` +
      "facturación, presupuestos, seguimiento de cobros y resúmenes, válidos para cualquier oficio.",

    // Prácticas generales, no sectoriales: válidas en cualquier gremio.
    facts: [
      {
        id: "fact-numeracion",
        topic: "facturacion",
        fact: "Las facturas llevan numeración correlativa sin saltos ni duplicados, y se conservan junto a sus justificantes para la gestoría.",
      },
      {
        id: "fact-presupuesto",
        topic: "presupuestos",
        fact: "En trabajos de importe significativo conviene presupuesto aceptado por escrito antes de empezar: evita discusiones al cobrar.",
      },
      {
        id: "fact-reclamacion",
        topic: "impagos",
        fact: "Una escalada razonable de reclamación de impagos: recordatorio amistoso a los 7 días del vencimiento, segundo aviso a los 21 y propuesta de plan de pago a los 45.",
      },
      {
        id: "fact-conciliacion",
        topic: "cierre",
        fact: "Al cierre de mes se concilia lo cobrado con lo facturado y se revisa qué facturas siguen pendientes.",
      },
      {
        id: "fact-sectorial",
        topic: "sector",
        fact: "Los requisitos específicos del sector de este usuario (impuestos aplicables, documentos obligatorios, formatos exigidos por terceros) NO están en esta base: cualquier mención debe marcarse «pendiente de verificar».",
      },
    ],

    workflows: [
      {
        id: "wf-alta",
        name: "Alta de clientes y documentación",
        description:
          "Cada cliente nuevo entra con su ficha completa: datos de contacto, datos fiscales y lo acordado, todo en un sitio.",
        typicalTasks: [
          "Ficha del cliente con datos de contacto y fiscales",
          "Registro de lo acordado (alcance y precio)",
          "Documentación específica de tu sector — pendiente de verificar",
        ],
        automationLevel: "asistida",
      },
      {
        id: "wf-presupuestos",
        name: "Presupuestos antes de empezar",
        description:
          "FlowDesk deja cada propuesta lista para enviar y avisa si se queda sin respuesta.",
        typicalTasks: [
          "Presupuesto preparado a partir de tus tarifas",
          "Aviso si un presupuesto lleva días sin respuesta",
          "Conversión del presupuesto aceptado en factura",
        ],
        automationLevel: "asistida",
        onlyIf: "budgets",
      },
      {
        id: "wf-facturacion",
        name: "Facturación al día",
        description:
          "FlowDesk emite cada factura en el momento adecuado, con numeración correlativa y tus tarifas.",
        typicalTasks: [
          "Factura emitida al cerrar cada trabajo",
          "Numeración correlativa sin saltos",
          "Control de lo facturado y lo pendiente de facturar",
        ],
        automationLevel: "automatica",
      },
      {
        id: "wf-cobros",
        name: "Seguimiento de cobros e impagos",
        description:
          "FlowDesk vigila qué facturas siguen sin cobrar y reclama con recordatorios escalonados, sin que tengas que perseguir a nadie.",
        typicalTasks: [
          "Recordatorio amistoso a los 7 días de vencimiento",
          "Segundo aviso a los 21 días y propuesta de plan de pago a los 45",
          "Resumen de deuda pendiente siempre al día",
        ],
        automationLevel: "automatica",
      },
      {
        id: "wf-equipo",
        name: "Coordinación del equipo",
        description:
          "La actividad se reparte entre los miembros del equipo: cada uno ve sus clientes, su trabajo y su parte del papeleo.",
        typicalTasks: [
          "Actividad y facturación desglosadas por persona",
          "Documentos pendientes asignados a quien corresponde",
        ],
        automationLevel: "manual",
        onlyIf: "team",
      },
      {
        id: "wf-cierre",
        name: "Cierre y resumen del mes",
        description:
          "Una foto clara de tu mes: qué has facturado, qué has cobrado, qué falta, y los papeles listos para la gestoría.",
        typicalTasks: [
          "Resumen mensual de ingresos y pendientes",
          "Listado de facturas para la gestoría",
          "Aviso de cualquier cobro que se esté retrasando",
        ],
        automationLevel: "automatica",
      },
    ],

    // El núcleo universal no trae tarifas: las define el usuario en
    // «Mis tarifas» (página de facturas) y viven en su configuración.
    services: [],

    invoicing: {
      // Tipo general español por defecto; el usuario puede cambiarlo
      // en su configuración. Verificar siempre el tipo de su actividad.
      taxRatePercent: 21,
      taxNote:
        "IVA al tipo general del 21 % — verifica el tipo aplicable a tu actividad (pendiente de verificar).",
      numberPrefix: "FD",
    },
  };
}

function capitalize(text: string): string {
  return text.length > 0 ? text[0].toUpperCase() + text.slice(1) : text;
}
