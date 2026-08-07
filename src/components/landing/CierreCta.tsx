import Link from "next/link";

export function CierreCta() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="rounded-3xl bg-brand-deep px-8 py-14 text-center text-white sm:px-14">
          <h2 className="font-display mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">
            ¿Qué harías con una semana sin papeleo?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
            Cuéntanos cómo trabajas y mira las fases que FlowDesk diseñaría
            para ti. Dos minutos, sin tarjeta.
          </p>
          <Link
            href="/onboarding"
            className="mt-8 inline-block rounded-full bg-accent px-8 py-3 font-semibold text-brand-deep transition hover:brightness-110"
          >
            Empieza tu prueba gratuita
          </Link>
        </div>
      </div>
    </section>
  );
}
