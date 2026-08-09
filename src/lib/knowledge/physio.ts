// ============================================================
// MÓDULO DE PROFUNDIDAD: clínicas de fisioterapia.
//
// PLACEHOLDER — primer módulo de gremio y plantilla de lo que es
// un módulo. TODOS los datos son de EJEMPLO y NO están verificados;
// la fiabilidad real llega cuando se sustituyan por conocimiento
// verificado del sector (sección 8 del contexto).
//
// Añadir un gremio nuevo = crear un archivo como este y
// registrarlo en el resolvedor (src/lib/knowledge/index.ts).
// ============================================================

import type { GuildKnowledge } from "@/lib/knowledge/types";

export const physioKnowledge: GuildKnowledge = {
  id: "fisioterapia",
  name: "Clínicas de fisioterapia",
  depth: "module",
  isPlaceholder: true,
  description:
    "Profesionales y clínicas de fisioterapia que cobran por sesión o por bonos, " +
    "tramitan partes con mutuas y aseguradoras, y persiguen cobros pendientes.",

  // DATOS DE EJEMPLO — redactados como los usaría el RAG real.
  facts: [
    {
      id: "fact-cobro-sesion",
      topic: "facturacion",
      fact: "El cobro habitual es por sesión suelta o por bonos de 5 o 10 sesiones pagados por adelantado; los bonos requieren llevar el control de sesiones consumidas.",
    },
    {
      id: "fact-iva",
      topic: "facturacion",
      fact: "Los servicios de fisioterapia asistencial están exentos de IVA en España, por lo que las facturas al paciente no llevan IVA (dato de ejemplo: verificar antes de producción).",
    },
    {
      id: "fact-partes-mutua",
      topic: "mutuas",
      fact: "Los partes de mutua laboral exigen: datos del paciente, número de expediente o autorización, fechas y número de sesiones realizadas, evolución y firma del profesional; cada mutua tiene su propio formato.",
    },
    {
      id: "fact-autorizacion-previa",
      topic: "mutuas",
      fact: "Las aseguradoras de salud suelen exigir autorización previa por número de sesiones; superar las sesiones autorizadas sin renovar la autorización implica sesiones no cobrables.",
    },
    {
      id: "fact-plazo-pago",
      topic: "impagos",
      fact: "Mutuas y aseguradoras pagan típicamente a 30-60 días de la presentación de la facturación mensual; conviene conciliar cada pago recibido con las sesiones facturadas.",
    },
    {
      id: "fact-reclamacion",
      topic: "impagos",
      fact: "La reclamación de impagos a pacientes sigue una escalada: recordatorio amistoso a los 7 días, segundo aviso a los 21, y propuesta de plan de pago o reclamación formal a los 45.",
    },
    {
      id: "fact-consentimiento",
      topic: "documentacion",
      fact: "Antes de iniciar tratamiento se recogen consentimiento informado y datos de salud del paciente (protección de datos de categoría especial).",
    },
  ],

  // Flujos del gremio, redactados de cara al usuario. El generador
  // demo los filtra según el perfil (onlyIf) y los muestra tal cual;
  // el motor de IA los usa como materia prima para personalizar más.
  workflows: [
    {
      id: "wf-alta",
      name: "Alta de pacientes y documentación inicial",
      description:
        "Cada paciente nuevo entra con su ficha completa y su consentimiento firmado, sin papeles sueltos.",
      typicalTasks: [
        "Ficha del paciente con datos de contacto y salud",
        "Consentimiento informado listo para firmar",
        "Presupuesto o propuesta de bono si el tratamiento es largo",
      ],
      automationLevel: "asistida",
    },
    {
      id: "wf-facturacion",
      name: "Facturación de sesiones y bonos",
      description:
        "FlowDesk emite cada factura sin IVA (servicio asistencial exento) en el momento adecuado y lleva el control de sesiones y bonos consumidos.",
      typicalTasks: [
        "Factura emitida al cerrar cada sesión o bono",
        "Control de sesiones restantes en cada bono",
        "Aviso cuando un bono está a punto de agotarse",
      ],
      automationLevel: "automatica",
    },
    {
      id: "wf-mutuas",
      name: "Partes y facturación a mutuas y aseguradoras",
      description:
        "FlowDesk prepara cada parte con los campos que exige cada entidad, vigila las sesiones autorizadas y agrupa la facturación mensual. Tú solo revisas y firmas.",
      typicalTasks: [
        "Parte de evolución en el formato de cada mutua",
        "Alerta antes de superar las sesiones autorizadas",
        "Remesa mensual de facturación por entidad",
      ],
      automationLevel: "asistida",
      onlyIf: "insurers",
    },
    {
      id: "wf-cobros",
      name: "Seguimiento de cobros e impagos",
      description:
        "FlowDesk concilia lo cobrado con lo facturado (las entidades pagan a 30-60 días) y reclama los impagos con recordatorios escalonados.",
      typicalTasks: [
        "Conciliación de pagos de mutuas y aseguradoras",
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
        "La actividad se reparte entre los miembros del equipo: cada uno ve sus pacientes, sus sesiones y su parte del papeleo.",
      typicalTasks: [
        "Actividad y facturación desglosadas por profesional",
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
        "Detección de bonos y autorizaciones a punto de agotarse",
      ],
      automationLevel: "automatica",
    },
  ],

  // Tarifas DE EJEMPLO (sin verificar), en céntimos. Los importes
  // los calcula src/lib/invoices.ts en código, nunca el modelo.
  services: [
    { id: "valoracion", name: "Valoración inicial", defaultPriceCents: 5000 },
    { id: "sesion", name: "Sesión de fisioterapia individual", defaultPriceCents: 4500 },
    { id: "bono-5", name: "Bono de 5 sesiones", defaultPriceCents: 20000 },
    { id: "bono-10", name: "Bono de 10 sesiones", defaultPriceCents: 38000 },
    { id: "domicilio", name: "Sesión a domicilio", defaultPriceCents: 6000 },
  ],

  // Reglas de facturación DE EJEMPLO (sin verificar). Son normativa
  // ESPAÑOLA: solo aplican si el usuario opera en España.
  invoicing: {
    taxRatePercent: 0,
    taxNote:
      "Servicio sanitario exento de IVA (art. 20.Uno.3º LIVA — dato de ejemplo, pendiente de verificar).",
    numberPrefix: "FD",
    country: "ES",
  },
};
