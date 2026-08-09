import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Halo verde muy suave detrás del hero, para dar profundidad
          sin ruido (contención premium). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-32 h-96 bg-[radial-gradient(60%_60%_at_50%_0%,var(--brand-soft),transparent)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24">
        <div>
          <p className="rise rise-1 mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium text-brand-deep">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Para autónomos y pequeños negocios
          </p>

          <h1 className="rise rise-1 font-serif text-[2.6rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
            Tu negocio genera papeleo.{" "}
            <span className="text-brand">FlowDesk lo hace por ti.</span>
          </h1>

          <p className="rise rise-2 mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Facturas, cobros y trámites: FlowDesk los prepara solos, para que tú
            te dediques a tu trabajo.
          </p>

          <div className="rise rise-3 mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Link
              href="/onboarding"
              className="w-full rounded-full bg-brand px-8 py-3.5 text-center font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-deep hover:shadow-md sm:w-auto"
            >
              Pruébala gratis
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-2 text-sm font-medium text-brand-deep">
              <CheckCircle small />
              Sin tarjeta · Listo en dos minutos
            </span>
          </div>
        </div>

        {/* Visual propio: el papeleo que se prepara solo. */}
        <div className="rise rise-4">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}

/**
 * Composición hecha a medida (sin stock): una hoja donde el papeleo
 * se completa solo y espera tu visto bueno. Es el producto, mostrado.
 */
function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-[0_20px_60px_-30px_rgba(14,74,66,0.45)]">
      {/* Sello "Listo": el resultado de un vistazo. */}
      <span className="absolute -right-3 -top-3 rotate-[10deg] rounded-xl border-2 border-brand bg-surface px-3 py-1.5 shadow-sm">
        <span className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-brand">
          <CheckCircle small />
          Listo
        </span>
      </span>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Preparado por FlowDesk</p>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
          Esta semana
        </span>
      </div>

      <ul className="mt-5 space-y-3">
        <DocRow title="Factura FD-2026-0007" detail="Enviada a tu cliente" done />
        <DocRow title="Recordatorio de cobro" detail="Preparando…" filling />
        <DocRow title="Recibo del material" detail="Listo para firmar" done />
      </ul>

      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-deep px-4 py-3.5 text-white">
        <CheckCircle />
        <p className="text-sm font-medium">
          Tú solo apruebas. Nada sale sin tu permiso.
        </p>
      </div>
    </div>
  );
}

function DocRow({
  title,
  detail,
  done,
  filling,
}: {
  title: string;
  detail: string;
  done?: boolean;
  filling?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          done ? "bg-brand-soft text-brand" : "bg-accent/15 text-accent"
        }`}
      >
        {done ? <CheckCircle small /> : <DocGlyph />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{title}</p>
        {filling ? (
          <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-line">
            <span className="fill-bar block h-full w-2/3 rounded-full bg-accent" />
          </span>
        ) : (
          <p className="text-xs text-muted">{detail}</p>
        )}
      </div>
    </li>
  );
}

// --- Iconos (SVG propios, sin emojis) ------------------------

function CheckCircle({ small }: { small?: boolean }) {
  const size = small ? 18 : 22;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity={small ? 0.15 : 0.2} />
      <path
        d="M8 12.5l2.5 2.5 5-5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 3h7l4 4v14a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13 3v5h5M9 13h6M9 16.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
