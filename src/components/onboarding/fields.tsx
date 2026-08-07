"use client";

// Controles reutilizables del cuestionario: opciones únicas
// (tipo radio) y opciones múltiples (tipo checkbox), con la
// estética de tarjeta seleccionable.

export interface FieldOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function OptionGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: FieldOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              selected
                ? "border-brand bg-brand-soft"
                : "border-line bg-surface hover:border-brand/50"
            }`}
          >
            <span className="block font-semibold text-ink">{option.label}</span>
            {option.hint && (
              <span className="mt-0.5 block text-sm text-muted">
                {option.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function CheckGroup<T extends string>({
  options,
  values,
  onToggle,
}: {
  options: FieldOption<T>[];
  values: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const selected = values.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onToggle(option.value)}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
              selected
                ? "border-brand bg-brand-soft"
                : "border-line bg-surface hover:border-brand/50"
            }`}
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                selected
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-surface text-transparent"
              }`}
            >
              ✓
            </span>
            <span>
              <span className="block font-semibold text-ink">
                {option.label}
              </span>
              {option.hint && (
                <span className="mt-0.5 block text-sm text-muted">
                  {option.hint}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
