import Link from "next/link";
import { PAID_PLANS, PER_EMPLOYEE_ADDON_CENTS } from "@/lib/pricing";
import { formatMoney } from "@/lib/country";
import { Reveal } from "@/components/landing/Reveal";

// Los precios salen de src/lib/pricing.ts (única fuente de verdad,
// compartida con el checkout): lo que se muestra es lo que se cobra.
// Cifras orientativas para el mercado peruano; pagos en modo prueba.
const individual = PAID_PLANS.find((plan) => plan.id === "individual")!;
const empresa = PAID_PLANS.find((plan) => plan.id === "empresa")!;

const cards = [
  {
    name: individual.name,
    price: formatMoney(individual.amountCents, individual.currency),
    unit: "/mes",
    audience: individual.audience,
    features: individual.features,
    highlighted: true,
    badge: "Para empezar",
  },
  {
    name: "Por empleado",
    price: `+${formatMoney(PER_EMPLOYEE_ADDON_CENTS, "PEN")}`,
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
    name: empresa.name,
    price: formatMoney(empresa.amountCents, empresa.currency),
    unit: "/mes",
    audience: empresa.audience,
    features: empresa.features,
    highlighted: false,
    badge: null,
  },
];

export function Precios() {
  return (
    <section id="precios" className="py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Un precio pequeño por recuperar tus horas
          </h2>
          <p className="mt-3 text-muted">
            Empieza gratis, sin tarjeta. Los pagos están en pruebas: no se cobra
            nada todavía.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {cards.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-3xl border bg-surface p-7 transition-all duration-200 hover:-translate-y-1 ${
                plan.highlighted
                  ? "border-brand shadow-[0_20px_50px_-30px_rgba(14,74,66,0.5)]"
                  : "border-line hover:border-brand/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold text-ink">
                  {plan.name}
                </h3>
                {plan.badge && (
                  <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className="mt-4">
                <span className="font-serif text-4xl font-semibold text-ink">
                  {plan.price}
                </span>
                <span className="text-muted">{plan.unit}</span>
              </p>
              <p className="mt-2 text-sm text-muted">{plan.audience}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <svg
                      className="mt-0.5 shrink-0 text-brand"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden
                    >
                      <path
                        d="M20 7L10 17l-5-5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href="/onboarding"
                className={`mt-7 rounded-full px-5 py-3 text-center text-sm font-semibold transition ${
                  plan.highlighted
                    ? "bg-brand text-white hover:bg-brand-deep"
                    : "border border-line bg-surface text-brand-deep hover:border-brand"
                }`}
              >
                Pruébala gratis
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
