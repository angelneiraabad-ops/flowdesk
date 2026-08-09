"use client";

// ============================================================
// Preparador de facturas (capa 1 + aprobación de capa 2).
//
// Flujo: elegir servicio (o describirlo) → la app monta el
// borrador completo (importes SIEMPRE en código) → el usuario lo
// revisa y APRUEBA → se guarda en su historial y puede imprimirlo
// o guardarlo como PDF. El envío al cliente es simulado
// (PLACEHOLDER de la capa 2).
// ============================================================

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Invoice, UserProfile, UserSettings } from "@/types";
import { EMPTY_SETTINGS } from "@/types";
import { loadState, saveInvoices, saveSettings } from "@/lib/storage";
import { getCurrentUser, isAuthEnabled } from "@/lib/auth";
import { getGuildKnowledge } from "@/lib/knowledge";
import {
  invoiceCurrency,
  invoiceTaxName,
  nextInvoiceNumber,
  resolveInvoicingConfig,
} from "@/lib/invoices";
import {
  COUNTRY_PRESETS,
  currencySymbol,
  formatMoney,
  type CountryCode,
} from "@/lib/country";

export default function InvoicesPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [settings, setSettings] = useState<UserSettings>(EMPTY_SETTINGS);
  const [ready, setReady] = useState(false);

  // Formulario
  const [serviceId, setServiceId] = useState<string>("");
  const [customConcept, setCustomConcept] = useState("");
  const [clientName, setClientName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [unitPriceEuros, setUnitPriceEuros] = useState("");

  // Borrador y estados de trabajo
  const [draft, setDraft] = useState<Invoice | null>(null);
  const [conceptBy, setConceptBy] = useState<{ provider: string; model: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const knowledge = profile ? getGuildKnowledge(profile.profession) : null;
  // Catálogo y reglas efectivos: tarifas del usuario + módulo (si hay).
  const config = knowledge ? resolveInvoicingConfig(knowledge, settings) : null;

  // Al entrar: sesión (si procede) y estado guardado.
  useEffect(() => {
    async function restore() {
      if (isAuthEnabled()) {
        const user = await getCurrentUser();
        if (!user) {
          router.replace("/login");
          return;
        }
      }
      const stored = await loadState();
      if (!stored.profile) {
        router.replace("/onboarding");
        return;
      }
      setProfile(stored.profile);
      setInvoices(stored.invoices);
      setSettings(stored.settings);
      setReady(true);
    }
    void restore().catch((restoreError) => {
      console.error("[facturas] Error cargando el estado:", restoreError);
      setError("No se pudo cargar tu historial. Recarga la página.");
    });
  }, [router]);

  // Al elegir un servicio del catálogo, precargar su tarifa.
  function handleServiceChange(id: string) {
    setServiceId(id);
    const service = config?.services.find((s) => s.id === id);
    setUnitPriceEuros(service ? (service.defaultPriceCents / 100).toFixed(2) : "");
  }

  /** Persiste la configuración sin bloquear la interfaz. */
  function updateSettings(next: UserSettings) {
    setSettings(next);
    saveSettings(next).catch((settingsError) =>
      console.error("[facturas] Error guardando la configuración:", settingsError),
    );
  }

  async function prepareDraft() {
    if (!profile) return;
    setError(null);
    setBusy(true);
    setDraft(null);
    try {
      const response = await fetch("/api/prepare-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profession: profile.profession,
          clientName,
          serviceId: serviceId || null,
          customConcept,
          quantity,
          unitPriceCents: unitPriceEuros
            ? Math.round(Number(unitPriceEuros.replace(",", ".")) * 100)
            : undefined,
          existingInvoices: invoices,
          settings,
        }),
      });
      const data = (await response.json()) as {
        invoice?: Invoice;
        conceptBy?: { provider: string; model: string } | null;
        error?: string;
      };
      if (!response.ok || !data.invoice) {
        throw new Error(data.error ?? `HTTP ${response.status}`);
      }
      setDraft(data.invoice);
      setConceptBy(data.conceptBy ?? null);
    } catch (prepareError) {
      setError(
        prepareError instanceof Error
          ? prepareError.message
          : "No se pudo preparar el borrador.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function approveDraft() {
    if (!draft || !knowledge) return;
    setBusy(true);
    setError(null);
    try {
      // La numeración se recalcula al aprobar (en código) para
      // garantizar el correlativo aunque el borrador haya esperado.
      const approved: Invoice = {
        ...draft,
        number: nextInvoiceNumber(
          invoices,
          knowledge.invoicing.numberPrefix,
          new Date(),
        ),
        status: "aprobada",
      };
      const next = [...invoices, approved];
      await saveInvoices(next);
      setInvoices(next);
      setDraft(null);
      setCustomConcept("");
    } catch (approveError) {
      console.error("[facturas] Error guardando la factura:", approveError);
      setError("No se pudo guardar la factura. Vuelve a intentarlo.");
    } finally {
      setBusy(false);
    }
  }

  // PLACEHOLDER capa 2: el envío real al cliente (email) aún no
  // existe; este botón solo marca la factura como "enviada".
  async function simulateSend(invoiceId: string) {
    const next = invoices.map((invoice) =>
      invoice.id === invoiceId ? { ...invoice, sentSimulated: true } : invoice,
    );
    setInvoices(next);
    saveInvoices(next).catch((sendError) =>
      console.error("[facturas] Error guardando el envío simulado:", sendError),
    );
  }

  if (!ready) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
      </main>
    );
  }

  const history = [...invoices].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  return (
    <main className="flex-1">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="font-display text-lg font-bold text-brand-deep">
            FlowDesk<span className="text-accent">.</span>
          </Link>
          <Link
            href="/workspace"
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink"
          >
            ← Volver al panel
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-ink">Facturas</h1>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
            La app prepara, tú apruebas
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-muted">
          Indica qué has hecho y FlowDesk monta la factura completa: concepto,
          importes, impuestos y numeración. Tú solo la revisas y apruebas.
        </p>

        {/* Formulario de preparación */}
        <section className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-ink">
            1 · ¿Qué has hecho?
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Servicio</span>
              <select
                value={serviceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
              >
                <option value="">Otro (descríbelo abajo)</option>
                {config?.services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} —{" "}
                    {formatMoney(service.defaultPriceCents, config.currency)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Cliente</span>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nombre del paciente o cliente"
                className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
              />
            </label>
            {serviceId === "" && (
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-ink">
                  Describe el trabajo realizado
                </span>
                <input
                  type="text"
                  value={customConcept}
                  onChange={(e) => setCustomConcept(e.target.value)}
                  placeholder="p. ej. tratamiento de recuperación de esguince, 3 visitas"
                  className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
                />
              </label>
            )}
            <label className="block">
              <span className="text-sm font-semibold text-ink">Cantidad</span>
              <input
                type="number"
                min={1}
                max={999}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-1 w-28 rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">
                Precio unitario ({currencySymbol(config?.currency ?? "PEN")})
              </span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitPriceEuros}
                onChange={(e) => setUnitPriceEuros(e.target.value)}
                placeholder="0,00"
                className="mt-1 w-36 rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-brand"
              />
            </label>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => void prepareDraft()}
            disabled={busy || clientName.trim() === ""}
            className="mt-5 rounded-full bg-brand px-7 py-2.5 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-40"
          >
            {busy && !draft ? "Preparando…" : "Preparar borrador"}
          </button>
        </section>

        {/* Configuración: las tarifas propias del usuario. Es lo que
            hace que facturar funcione en CUALQUIER profesión, tenga o
            no módulo de gremio. */}
        {knowledge && config && (
          <details className="mt-6 rounded-2xl border border-line bg-surface p-6">
            <summary className="font-display cursor-pointer text-lg font-bold text-ink">
              Mis tarifas y país
              {settings.services.length > 0 && ` (${settings.services.length})`}
            </summary>
            <TarifasEditor
              settings={settings}
              taxName={config.taxName}
              // El tipo por defecto que aplicaría si el usuario no fija uno.
              defaultTaxRatePercent={
                resolveInvoicingConfig(knowledge, {
                  ...settings,
                  taxRatePercent: null,
                }).invoicing.taxRatePercent
              }
              currency={config.currency}
              hasModuleCatalog={knowledge.services.length > 0}
              onChange={updateSettings}
            />
          </details>
        )}

        {/* Borrador para revisar y aprobar */}
        {draft && (
          <section className="mt-8 rounded-2xl border-2 border-brand bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                2 · Revisa el borrador
              </h2>
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
                Borrador {draft.number}
              </span>
            </div>

            <InvoiceSummary invoice={draft} />

            {conceptBy && (
              <p className="mt-3 text-xs text-muted">
                Concepto redactado con IA · {conceptBy.provider}/{conceptBy.model}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void approveDraft()}
                disabled={busy}
                className="rounded-full bg-brand px-7 py-2.5 font-semibold text-white transition enabled:hover:bg-brand-deep disabled:opacity-40"
              >
                {busy ? "Guardando…" : "Aprobar factura"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                disabled={busy}
                className="rounded-full px-5 py-2.5 font-semibold text-muted transition hover:text-ink"
              >
                Descartar
              </button>
            </div>
          </section>
        )}

        {/* Historial */}
        <section className="mt-8">
          <h2 className="font-display text-lg font-bold text-ink">
            Historial ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-line bg-surface p-6 text-muted">
              Aún no has aprobado ninguna factura. La primera aparecerá aquí.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {history.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {invoice.number} · {invoice.clientName}
                    </p>
                    <p className="text-sm text-muted">
                      {invoice.issueDate} · {invoice.lines[0]?.concept}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {invoice.sentSimulated && (
                      <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
                        Enviada (simulado)
                      </span>
                    )}
                    <span className="font-display font-bold text-ink">
                      {formatMoney(invoice.totalCents, invoiceCurrency(invoice))}
                    </span>
                    <Link
                      href={`/facturas/${invoice.id}/imprimir`}
                      className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-brand-deep transition hover:border-brand"
                    >
                      Imprimir / PDF
                    </Link>
                    {!invoice.sentSimulated && (
                      <button
                        type="button"
                        onClick={() => void simulateSend(invoice.id)}
                        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink"
                        title="El envío real por email llegará con la capa 2"
                      >
                        Enviar (simulado)
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

/** Editor de país, tarifas e impuesto del usuario (se guardan solos). */
function TarifasEditor({
  settings,
  taxName,
  defaultTaxRatePercent,
  currency,
  hasModuleCatalog,
  onChange,
}: {
  settings: UserSettings;
  taxName: string;
  defaultTaxRatePercent: number;
  currency: "PEN" | "EUR";
  hasModuleCatalog: boolean;
  onChange: (next: UserSettings) => void;
}) {
  const [name, setName] = useState("");
  const [priceEuros, setPriceEuros] = useState("");

  function addService() {
    const priceCents = Math.round(Number(priceEuros.replace(",", ".")) * 100);
    if (name.trim() === "" || !Number.isFinite(priceCents) || priceCents < 0) return;
    onChange({
      ...settings,
      services: [
        ...settings.services,
        { id: crypto.randomUUID(), name: name.trim(), priceCents },
      ],
    });
    setName("");
    setPriceEuros("");
  }

  function removeService(id: string) {
    onChange({
      ...settings,
      services: settings.services.filter((service) => service.id !== id),
    });
  }

  return (
    <div className="mt-4">
      {/* País: decide moneda y impuesto (IGV en Perú, IVA en España). */}
      <label className="block">
        <span className="text-sm font-semibold text-ink">País donde operas</span>
        <select
          value={settings.country ?? "PE"}
          onChange={(e) =>
            onChange({ ...settings, country: e.target.value as CountryCode })
          }
          className="mt-1 w-52 rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-brand"
        >
          {Object.values(COUNTRY_PRESETS).map((preset) => (
            <option key={preset.code} value={preset.code}>
              {preset.name} ({currencySymbol(preset.currency.code)} ·{" "}
              {preset.tax.name})
            </option>
          ))}
        </select>
      </label>

      <p className="mt-4 text-sm text-muted">
        {hasModuleCatalog
          ? "Añade tarifas propias además de las de tu gremio; aparecerán en el selector de servicios."
          : "Define aquí tus servicios y precios; aparecerán en el selector para facturar en un clic."}
      </p>

      {settings.services.length > 0 && (
        <ul className="mt-4 space-y-2">
          {settings.services.map((service) => (
            <li
              key={service.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-2.5 text-sm"
            >
              <span className="font-semibold text-ink">{service.name}</span>
              <span className="flex items-center gap-3">
                <span>{formatMoney(service.priceCents, currency)}</span>
                <button
                  type="button"
                  onClick={() => removeService(service.id)}
                  aria-label={`Eliminar ${service.name}`}
                  className="text-lg leading-none text-muted transition hover:text-ink"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block flex-1">
          <span className="text-sm font-semibold text-ink">Servicio</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="p. ej. Sesión de fotos de producto"
            className="mt-1 w-full rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-brand"
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Precio ({currencySymbol(currency)})
          </span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={priceEuros}
            onChange={(e) => setPriceEuros(e.target.value)}
            placeholder="0,00"
            className="mt-1 w-32 rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-brand"
          />
        </label>
        <button
          type="button"
          onClick={addService}
          className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-brand-deep transition hover:border-brand"
        >
          Añadir
        </button>
      </div>

      <label className="mt-5 block">
        <span className="text-sm font-semibold text-ink">
          Tipo de {taxName} (%)
        </span>
        <input
          type="number"
          min={0}
          max={100}
          value={settings.taxRatePercent ?? ""}
          onChange={(e) =>
            onChange({
              ...settings,
              taxRatePercent:
                e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
            })
          }
          placeholder={String(defaultTaxRatePercent)}
          className="mt-1 w-28 rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-brand"
        />
        <span className="mt-1 block text-xs text-muted">
          Vacío = el de tu país/gremio ({defaultTaxRatePercent} %). Verifica el
          tipo aplicable a tu actividad.
        </span>
      </label>
    </div>
  );
}

/** Tabla-resumen del borrador: conceptos e importes calculados. */
function InvoiceSummary({ invoice }: { invoice: Invoice }) {
  const currency = invoiceCurrency(invoice);
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th className="py-2 pr-4 font-semibold">Concepto</th>
            <th className="py-2 pr-4 font-semibold">Cant.</th>
            <th className="py-2 pr-4 font-semibold">Precio</th>
            <th className="py-2 text-right font-semibold">Importe</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line, index) => (
            <tr key={index} className="border-b border-line">
              <td className="py-2 pr-4 text-ink">{line.concept}</td>
              <td className="py-2 pr-4">{line.quantity}</td>
              <td className="py-2 pr-4">
                {formatMoney(line.unitPriceCents, currency)}
              </td>
              <td className="py-2 text-right font-semibold text-ink">
                {formatMoney(line.totalCents, currency)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="py-2 pr-4 text-right text-muted">
              Subtotal
            </td>
            <td className="py-2 text-right">
              {formatMoney(invoice.subtotalCents, currency)}
            </td>
          </tr>
          <tr>
            <td colSpan={3} className="py-2 pr-4 text-right text-muted">
              {invoiceTaxName(invoice)} ({invoice.taxRatePercent} %)
            </td>
            <td className="py-2 text-right">
              {formatMoney(invoice.taxCents, currency)}
            </td>
          </tr>
          <tr>
            <td colSpan={3} className="py-2 pr-4 text-right font-semibold text-ink">
              Total
            </td>
            <td className="font-display py-2 text-right text-lg font-bold text-ink">
              {formatMoney(invoice.totalCents, currency)}
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-2 text-xs text-muted">{invoice.taxNote}</p>
    </div>
  );
}
