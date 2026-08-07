import Link from "next/link";

// PLACEHOLDER: precios de maqueta dentro de las horquillas del
// contexto (sección 5). No hay cobro real: los botones llevan a la
// prueba gratuita. La integración de pagos (Stripe) es de fase 2.
const plans = [
  {
    name: "Individual",
    price: "19 €",
    unit: "/mes",
    audience: "Para autónomos que trabajan en solitario.",
    features: [
      "Fases de trabajo diseñadas a tu medida",
      "Facturas y presupuestos automáticos",
      "Recordatorios de cobro escalonados",
    ],
    highlighted: true,
    badge: "Para empezar",
  },
  {
    name: "Por empleado",
    price: "+12 €",
    unit: "/empleado/mes",
    audience: "Añade miembros del equipo cuando los necesites.",
    features: [
      "Todo lo del plan Individual",
      "Cada miembro con su propio espacio",
      "Actividad y facturación por profesional",
    ],
    highlighted: false,
    badge: null,
  },
  {
    name: "Empresa",
    price: "79 €",
    unit: "/mes",
    audience: "Para PYMEs con todo el equipo integrado.",
    features: [
      "Equipo completo sin coste por miembro",
      "Resumen mensual de todo el negocio",
      "Soporte prioritario",
    ],
    highlighted: false,
    badge: null,
  },
];

export function Precios() {
  return (
    <section id="precios" className="border-y border-line bg-surface py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
          Un precio pequeño por recuperar tus horas
        </h2>
        <p className="mt-3 text-muted">
          Precios orientativos del prototipo — aún sin cobro real. Todos los
          planes empiezan con una prueba gratuita.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-2xl border bg-background p-6 ${
                plan.highlighted ? "border-brand shadow-md" : "border-line"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-ink">
                  {plan.name}
                </h3>
                {plan.badge && (
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className="mt-4">
                <span className="font-display text-4xl font-bold text-ink">
                  {plan.price}
                </span>
                <span className="text-muted">{plan.unit}</span>
              </p>
              <p className="mt-2 text-sm text-muted">{plan.audience}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-ink">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span className="text-brand">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href="/onboarding"
                className={`mt-6 rounded-full px-5 py-2.5 text-center text-sm font-semibold transition ${
                  plan.highlighted
                    ? "bg-brand text-white hover:bg-brand-deep"
                    : "border border-line bg-surface text-brand-deep hover:border-brand"
                }`}
              >
                Empezar la prueba gratuita
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
