import Link from "next/link";
import { isAuthEnabled } from "@/lib/auth";

export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-xl font-bold text-brand-deep">
          FlowDesk<span className="text-accent">.</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-muted sm:flex">
          <Link href="/#problema" className="hover:text-ink">El problema</Link>
          <Link href="/#como-funciona" className="hover:text-ink">Cómo funciona</Link>
          <Link href="/#precios" className="hover:text-ink">Precios</Link>
        </div>

        <div className="flex items-center gap-3">
          {isAuthEnabled() && (
            <Link
              href="/login"
              className="text-sm font-medium text-muted transition hover:text-ink"
            >
              Entrar
            </Link>
          )}
          <Link
            href="/onboarding"
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Prueba gratuita
          </Link>
        </div>
      </nav>
    </header>
  );
}
