import { Reveal } from "@/components/landing/Reveal";

// ============================================================
// Prueba social (testimonios) — HUECO PREVISTO, vacío por ahora.
//
// Honestidad innegociable: aquí NO se inventan testimonios, logos
// ni cifras. La sección está maquetada y lista, pero su uso está
// COMENTADO en src/app/page.tsx para que el sitio público no
// muestre un hueco vacío mientras no haya opiniones reales.
//
// Para activarla el día que tengas testimonios VERDADEROS:
//   1. Rellena TESTIMONIALS con opiniones reales (con permiso).
//   2. Descomenta <PruebaSocial /> en src/app/page.tsx.
// Si el array está vacío, la sección no renderiza nada (a prueba
// de despistes: nunca saldrá un bloque vacío en producción).
// ============================================================

interface Testimonial {
  quote: string;
  name: string;
  trade: string; // oficio (p. ej. "Electricista, Lima")
}

// Vacío a propósito. Ejemplo de la forma de un testimonio real:
//   { quote: "Dejé de perder los domingos con las facturas.",
//     name: "…", trade: "Fotógrafa, Arequipa" }
const TESTIMONIALS: Testimonial[] = [];

export function PruebaSocial() {
  if (TESTIMONIALS.length === 0) return null;

  return (
    <section className="border-t border-line bg-surface py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Lo que dicen quienes ya la usan
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, index) => (
            <Reveal
              key={t.name + index}
              delay={index * 100}
              className="flex flex-col rounded-3xl border border-line bg-background p-7"
            >
              <p className="flex-1 text-lg leading-relaxed text-ink">
                “{t.quote}”
              </p>
              <div className="mt-6">
                <p className="font-semibold text-ink">{t.name}</p>
                <p className="text-sm text-muted">{t.trade}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
