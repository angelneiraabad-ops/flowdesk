import Link from "next/link";
import { isAuthEnabled } from "@/lib/auth";

export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-serif text-2xl font-semibold text-brand-deep">
          FlowDesk<span className="text-accent">.</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-muted sm:flex">
          <Link href="/#como-funciona" className="transition hover:text-ink">
            Cómo funciona
          </Link>
          <Link href="/#precios" className="transition hover:text-ink">
            Precios
          </Link>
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
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-deep"
          >
            Pruébala gratis
          </Link>
        </div>
      </nav>
    </header>
  );
}
