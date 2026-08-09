import { Reveal } from "@/components/landing/Reveal";

// La sección que más costó entender: máxima claridad. Números
// grandes, mucho aire y una línea que conecta los pasos (la
// estructura numerada SIGNIFICA secuencia). Textos exactos aprobados.
const STEPS = [
  {
    title: "Cuéntale a qué te dedicas",
    text: "Respondes unas preguntas rápidas sobre tu negocio y cómo cobras.",
    glyph: <ChatGlyph />,
  },
  {
    title: "FlowDesk prepara tu papeleo",
    text: "Tus facturas, cobros y documentos quedan listos, sin que tú los hagas a mano.",
    glyph: <SparkGlyph />,
  },
  {
    title: "Tú solo apruebas",
    text: "Revisas lo que preparó y das el visto bueno. Nada sale sin tu permiso.",
    glyph: <CheckGlyph />,
  },
];

export function ComoFunciona() {
  return (
    <section id="como-funciona" className="border-y border-line bg-surface py-24">
      <div className="mx-auto max-w-3xl px-6">
        <Reveal>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Cómo funciona
          </h2>
          <p className="mt-4 text-lg text-muted">En tres pasos. De verdad.</p>
        </Reveal>

        <ol className="mt-14 space-y-2">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative flex gap-6 sm:gap-8">
              {/* Rail izquierdo: número + línea conectora que se dibuja. */}
              <div className="flex flex-col items-center">
                <Reveal
                  as="span"
                  delay={index * 120}
                  className="font-serif z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-2xl font-semibold text-white shadow-sm"
                >
                  {index + 1}
                </Reveal>
                {index < STEPS.length - 1 && (
                  <Reveal
                    as="span"
                    variant="connector"
                    delay={index * 120 + 200}
                    className="mt-1 w-0.5 flex-1 bg-line"
                  />
                )}
              </div>

              <Reveal delay={index * 120 + 80} className="flex-1 pb-12">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  {step.glyph}
                </div>
                <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-md text-lg leading-relaxed text-muted">
                  {step.text}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// --- Iconos propios (SVG, sin emojis) ------------------------

function ChatGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 5.5A1.5 1.5 0 015.5 4h13A1.5 1.5 0 0120 5.5v9a1.5 1.5 0 01-1.5 1.5H9l-4 4v-4H5.5A1.5 1.5 0 014 14.5v-9z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SparkGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3l1.8 4.9L19 9.7l-4.6 2.4L12 17l-2.4-4.9L5 9.7l5.2-1.8L12 3z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 7L10 17l-5-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
