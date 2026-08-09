import { Reveal } from "@/components/landing/Reveal";

// Una sola idea: FlowDesk es para cualquier autónomo. Los oficios
// variados hacen que quien llega se vea reflejado al instante (antes
// solo se hablaba de un sector y confundía).
const TRADES = [
  "Electricistas",
  "Fotógrafas",
  "Peluqueros",
  "Fisioterapeutas",
  "Fontaneros",
  "Diseñadoras",
  "Carpinteros",
  "Consultoras",
  "Instaladores",
  "Terapeutas",
];

export function ParaQuien() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <Reveal>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Da igual a qué te dediques.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
            Si emites facturas y persigues cobros, FlowDesk trabaja para ti.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-9 flex flex-wrap justify-center gap-2.5">
          {TRADES.map((trade) => (
            <span
              key={trade}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink"
            >
              {trade}
            </span>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
