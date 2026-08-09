// ============================================================
// Presets de país: impuesto y moneda como CONFIGURACIÓN, no como
// constantes repartidas por el código.
//
// Perú es el país por defecto (el negocio opera desde Perú):
// IGV 18 % y soles (S/, PEN). España queda disponible (IVA 21 %,
// euros) — útil para el módulo de fisioterapia de ejemplo, que es
// español. Añadir un país = añadir una entrada aquí.
// ============================================================

export type CountryCode = "PE" | "ES";

export type CurrencyCode = "PEN" | "EUR";

export interface CountryPreset {
  code: CountryCode;
  name: string;
  currency: { code: CurrencyCode; locale: string };
  /** Impuesto al consumo del país: nombre y tipo por defecto. */
  tax: { name: string; defaultRatePercent: number };
}

export const COUNTRY_PRESETS: Record<CountryCode, CountryPreset> = {
  PE: {
    code: "PE",
    name: "Perú",
    currency: { code: "PEN", locale: "es-PE" },
    tax: { name: "IGV", defaultRatePercent: 18 },
  },
  ES: {
    code: "ES",
    name: "España",
    currency: { code: "EUR", locale: "es-ES" },
    tax: { name: "IVA", defaultRatePercent: 21 },
  },
};

export const DEFAULT_COUNTRY: CountryCode = "PE";

/** Preset del país elegido, con Perú como respaldo seguro. */
export function getCountryPreset(
  code: CountryCode | null | undefined,
): CountryPreset {
  return COUNTRY_PRESETS[code ?? DEFAULT_COUNTRY] ?? COUNTRY_PRESETS[DEFAULT_COUNTRY];
}

/** Formatea céntimos en la moneda indicada: 4500 → "S/ 45.00" o "45,00 €". */
export function formatMoney(cents: number, currency: CurrencyCode): string {
  const locale = currency === "PEN" ? "es-PE" : "es-ES";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** Símbolo corto de la moneda, para etiquetas de formularios. */
export function currencySymbol(currency: CurrencyCode): string {
  return currency === "PEN" ? "S/" : "€";
}
