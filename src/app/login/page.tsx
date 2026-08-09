"use client";

// ============================================================
// Login: crear cuenta o iniciar sesión con email y contraseña.
// Si Supabase no está configurado, la pantalla lo explica y ofrece
// seguir en modo invitado (la app nunca revienta sin credenciales).
// ============================================================

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, isAuthEnabled, signIn, signUp } from "@/lib/auth";
import { attributePendingReferral } from "@/lib/referralClient";

type Mode = "entrar" | "crear";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Con sesión ya iniciada, esta pantalla no pinta nada que hacer.
  useEffect(() => {
    if (!isAuthEnabled()) return;
    void getCurrentUser().then((user) => {
      if (user) router.replace("/workspace");
    });
  }, [router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "entrar") {
        await signIn(email, password);
        // Cubre el alta con confirmación por email: al entrar por
        // primera vez se registra el referido pendiente.
        await attributePendingReferral();
        router.push("/workspace");
      } else {
        const { needsEmailConfirmation } = await signUp(email, password);
        if (needsEmailConfirmation) {
          setInfo(
            "Cuenta creada. Revisa tu correo y pulsa el enlace de confirmación; después vuelve aquí y entra.",
          );
        } else {
          // Alta con sesión inmediata: atribuir ya el referido.
          await attributePendingReferral();
          router.push("/onboarding");
        }
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Algo salió mal. Vuelve a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="font-display text-lg font-bold text-brand-deep"
        >
          FlowDesk<span className="text-accent">.</span>
        </Link>

        {!isAuthEnabled() ? (
          <GuestNotice />
        ) : (
          <div className="mt-6 rounded-3xl border border-line bg-surface p-8">
            {/* Selector entrar / crear cuenta */}
            <div className="flex rounded-full border border-line bg-background p-1 text-sm font-semibold">
              <ModeTab
                active={mode === "entrar"}
                onClick={() => setMode("entrar")}
              >
                Iniciar sesión
              </ModeTab>
              <ModeTab
                active={mode === "crear"}
                onClick={() => setMode("crear")}
              >
                Crear cuenta
              </ModeTab>
            </div>

            <h1 className="font-display mt-6 text-2xl font-bold text-ink">
              {mode === "entrar"
                ? "Me alegro de verte de nuevo"
                : "Empieza a recuperar tu tiempo"}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {mode === "entrar"
                ? "Tu espacio de trabajo te espera donde lo dejaste."
                : "Solo necesitas un email y una contraseña."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block">
                <span className="text-sm font-semibold text-ink">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-ink">
                  Contraseña
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === "entrar" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
                />
              </label>

              {error && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {error}
                </p>
              )}
              {info && (
                <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-deep">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-brand px-6 py-3 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-50"
              >
                {busy
                  ? "Un momento…"
                  : mode === "entrar"
                    ? "Entrar"
                    : "Crear mi cuenta"}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

function ModeTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-full px-4 py-2 transition ${
        active ? "bg-brand text-white" : "text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function GuestNotice() {
  return (
    <div className="mt-6 rounded-3xl border border-line bg-surface p-8">
      <h1 className="font-display text-2xl font-bold text-ink">
        Cuentas aún no activadas
      </h1>
      <p className="mt-3 text-muted">
        Este FlowDesk todavía no tiene Supabase configurado, así que funciona
        en <span className="font-semibold text-ink">modo invitado</span>: puedes
        probarlo todo, pero tus datos viven solo en esta pestaña del navegador.
      </p>
      <p className="mt-2 text-sm text-muted">
        (Para activar cuentas: sigue la guía de configuración de Supabase del
        README y añade las claves a .env.local.)
      </p>
      <Link
        href="/onboarding"
        className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-deep"
      >
        Continuar como invitado
      </Link>
    </div>
  );
}
