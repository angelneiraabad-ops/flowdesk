"use client";

// Revela su contenido al entrar en pantalla, sin librerías.
//
// Regla de oro: el contenido es VISIBLE por defecto. Solo cuando el
// efecto corre de verdad (navegador que pinta) se "arma" el estado
// oculto —antes de pintar, con useLayoutEffect, para que no haya
// parpadeo— y luego un IntersectionObserver lo revela al hacer
// scroll. Si el efecto no llega a correr (entorno que no compone,
// JS roto), el contenido se queda visible: nunca desaparece.

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// useLayoutEffect en el navegador; useEffect en SSR (evita el aviso).
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Phase = "visible" | "armed" | "shown";

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "reveal",
  as: Tag = "div",
}: {
  children?: React.ReactNode;
  className?: string;
  /** Retraso en ms para escalonar varios elementos. */
  delay?: number;
  /** Clase de animación: "reveal" (por defecto) o "connector". */
  variant?: "reveal" | "connector";
  as?: React.ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [phase, setPhase] = useState<Phase>("visible");

  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Sin IntersectionObserver: no ocultamos nada, se queda visible.
    if (typeof IntersectionObserver === "undefined") return;

    // Armar el estado oculto antes de pintar (sin parpadeo).
    setPhase("armed");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase("shown");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);

    // Red de seguridad: si el observer no dispara, mostrar igual.
    const fallback = window.setTimeout(() => setPhase("shown"), 1600);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  // "visible" → sin clase de animación (contenido a la vista).
  // "armed"   → oculto y listo para animar.
  // "shown"   → animando hacia visible.
  const animClass =
    phase === "visible"
      ? ""
      : `${variant} ${phase === "shown" ? "is-visible" : ""}`;

  return (
    <Tag
      ref={ref}
      className={`${animClass} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
