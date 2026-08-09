export function Footer() {
  return (
    <footer className="border-t border-line py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-serif text-base font-semibold text-brand-deep">
            FlowDesk<span className="text-accent">.</span>
          </span>{" "}
          · El papeleo, hecho por ti.
        </p>
        {/* PLACEHOLDER: aviso de prototipo — retirar en producción */}
        <p>Prototipo — los datos y precios que ves son de ejemplo.</p>
      </div>
    </footer>
  );
}
