export function ComoFunciona() {
  const steps = [
    {
      title: "Cuéntanos cómo trabajas",
      text: "Un cuestionario de dos minutos: tu oficio, cómo cobras, qué papeles manejas y si trabajas solo o en equipo.",
    },
    {
      title: "FlowDesk diseña tus fases",
      text: "El motor combina tu perfil con el conocimiento de tu gremio y te propone tu flujo de trabajo: de la primera visita al cobro.",
    },
    {
      title: "Tú apruebas, FlowDesk ejecuta",
      text: "Lo repetitivo se hace solo: facturas, recordatorios, partes preparados. Lo importante espera siempre tu visto bueno.",
    },
  ];

  return (
    <section id="como-funciona" className="py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
          Cómo funciona
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl border border-line bg-surface p-6"
            >
              <span className="font-display inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
                {index + 1}
              </span>
              <h3 className="font-display mt-4 text-lg font-bold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
