import Link from "next/link";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
      <div>
        <p className="mb-4 inline-block rounded-full bg-brand-soft px-4 py-1 text-sm font-semibold text-brand-deep">
          Para autónomos y pequeños negocios
        </p>
        <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl lg:text-6xl">
          Deja de hacer lo que odias.{" "}
          <span className="text-brand">Vuelve a lo tuyo.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted">
          Facturas, impagos, partes de mutua, presupuestos… FlowDesk se encarga
          del papeleo que te roba horas cada semana, para que tú vuelvas a tus
          pacientes, tus obras o tus proyectos.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/onboarding"
            className="rounded-full bg-brand px-7 py-3 font-semibold text-white transition hover:bg-brand-deep"
          >
            Empieza tu prueba gratuita
          </Link>
          <a
            href="#como-funciona"
            className="rounded-full border border-line bg-surface px-7 py-3 font-semibold text-brand-deep transition hover:border-brand"
          >
            Ver cómo funciona
          </a>
        </div>
        <p className="mt-4 text-sm text-muted">
          Sin tarjeta. El cuestionario inicial dura dos minutos.
        </p>
      </div>

      {/* Vista previa del producto: el motivo de las "fases" es la firma
          visual de FlowDesk (lo que el usuario verá en su panel). */}
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <p className="text-sm font-semibold text-muted">
          Tus fases de trabajo, esta semana
        </p>
        <ul className="mt-4 space-y-3">
          <PreviewRow
            state="done"
            title="Factura de la sesión del martes"
            detail="Emitida y enviada a la paciente"
          />
          <PreviewRow
            state="active"
            title="Parte para la mutua"
            detail="Preparado con sus campos — pendiente de tu firma"
          />
          <PreviewRow
            state="scheduled"
            title="Recordatorio de cobro"
            detail="Se enviará el viernes si la factura sigue pendiente"
          />
        </ul>
        <p className="mt-5 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-deep">
          Tú apruebas lo importante. El resto se hace solo.
        </p>
      </div>
    </section>
  );
}

function PreviewRow({
  state,
  title,
  detail,
}: {
  state: "done" | "active" | "scheduled";
  title: string;
  detail: string;
}) {
  const dot = {
    done: "bg-brand",
    active: "bg-accent",
    scheduled: "border-2 border-line bg-surface",
  }[state];

  return (
    <li className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
      <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${dot}`} />
      <div>
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
    </li>
  );
}
