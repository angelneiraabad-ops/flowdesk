import Link from "next/link";
import { Reveal } from "@/components/landing/Reveal";

export function CierreCta() {
  return (
    <section className="pb-24 pt-4">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-brand-deep px-8 py-16 text-center text-white sm:px-14">
          {/* Brillo cálido muy tenue, un solo acento. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -bottom-24 h-64 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(217,154,43,0.25),transparent)]"
          />
          <h2 className="font-serif relative mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Deja que FlowDesk se ocupe del papeleo.
          </h2>
          <p className="relative mx-auto mt-4 max-w-lg text-lg text-white/85">
            Cuéntale a qué te dedicas y verás tu papeleo listo. Dos minutos, sin
            tarjeta.
          </p>
          <Link
            href="/onboarding"
            className="relative mt-8 inline-block rounded-full bg-accent px-8 py-3.5 font-semibold text-brand-deep transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
          >
            Pruébala gratis
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
