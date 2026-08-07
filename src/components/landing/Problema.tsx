export function Problema() {
  const pains = [
    {
      title: "Facturas y presupuestos",
      text: "Emitir, numerar, reenviar, corregir. Cada documento son diez minutos que no le cobras a nadie.",
    },
    {
      title: "Cobros que se retrasan",
      text: "Perseguir un impago incomoda, así que se pospone. Y mientras, el dinero que ya has trabajado no llega.",
    },
    {
      title: "Partes y trámites",
      text: "Cada mutua con su formato, cada aseguradora con sus plazos. Rellenar lo mismo tres veces, de tres formas distintas.",
    },
  ];

  return (
    <section id="problema" className="border-y border-line bg-surface py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
          Tu semana se va en papeles que nadie eligió hacer.
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {pains.map((pain) => (
            <div
              key={pain.title}
              className="rounded-2xl border border-line bg-background p-6"
            >
              <h3 className="font-display text-lg font-bold text-brand-deep">
                {pain.title}
              </h3>
              <p className="mt-2 text-muted">{pain.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-lg text-ink">
          Ese trabajo es repetitivo y sigue reglas claras.{" "}
          <span className="font-semibold text-brand">
            Justo el tipo de trabajo que no deberías estar haciendo tú.
          </span>
        </p>
      </div>
    </section>
  );
}
