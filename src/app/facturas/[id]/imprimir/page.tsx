"use client";

// ============================================================
// Vista imprimible de una factura aprobada. Desde aquí el usuario
// imprime o guarda como PDF con el diálogo del navegador.
// ============================================================

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Invoice, Subscription } from "@/types";
import { loadState } from "@/lib/storage";
import { invoiceCurrency, invoiceTaxName } from "@/lib/invoices";
import { formatMoney } from "@/lib/country";
import { appUrl, shouldShowPromoFooter } from "@/lib/branding";

export default function PrintInvoicePage({
  params,
}: PageProps<"/facturas/[id]/imprimir">) {
  const { id } = use(params);
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    void loadState()
      .then((stored) => {
        const found = stored.invoices.find((candidate) => candidate.id === id);
        if (found) {
          setInvoice(found);
          setSubscription(stored.subscription);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true));
  }, [id]);

  if (notFound) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-10">
        <p className="font-semibold text-ink">No encontramos esa factura.</p>
        <button
          type="button"
          onClick={() => router.push("/facturas")}
          className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white"
        >
          Volver a facturas
        </button>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 bg-white px-8 py-10 text-ink">
      {/* Controles — ocultos al imprimir */}
      <div className="no-print mb-8 flex items-center justify-between">
        <Link href="/facturas" className="text-sm font-semibold text-muted hover:text-ink">
          ← Volver
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white transition hover:bg-brand-deep"
        >
          Imprimir / Guardar como PDF
        </button>
      </div>

      {/* Documento */}
      <header className="flex items-start justify-between border-b-2 border-brand pb-6">
        <div>
          <p className="font-display text-2xl font-bold text-brand-deep">
            FlowDesk<span className="text-accent">.</span>
          </p>
          {/* PLACEHOLDER: los datos fiscales del emisor (nombre, NIF,
              dirección) se recogerán en el perfil en una fase posterior. */}
          <p className="mt-2 text-sm text-muted">
            Tus datos fiscales — pendiente de completar en tu perfil
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold">Factura</p>
          <p className="text-sm">{invoice.number}</p>
          <p className="text-sm text-muted">Fecha: {invoice.issueDate}</p>
        </div>
      </header>

      <section className="mt-6">
        <p className="text-sm font-semibold text-muted">Facturar a</p>
        <p className="font-semibold">{invoice.clientName}</p>
      </section>

      <table className="mt-8 w-full text-sm">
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
              <td className="py-3 pr-4">{line.concept}</td>
              <td className="py-3 pr-4">{line.quantity}</td>
              <td className="py-3 pr-4">
                {formatMoney(line.unitPriceCents, invoiceCurrency(invoice))}
              </td>
              <td className="py-3 text-right">
                {formatMoney(line.totalCents, invoiceCurrency(invoice))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 ml-auto w-64 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Subtotal</span>
          <span>{formatMoney(invoice.subtotalCents, invoiceCurrency(invoice))}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">
            {invoiceTaxName(invoice)} ({invoice.taxRatePercent} %)
          </span>
          <span>{formatMoney(invoice.taxCents, invoiceCurrency(invoice))}</span>
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
          <span>Total</span>
          <span>{formatMoney(invoice.totalCents, invoiceCurrency(invoice))}</span>
        </div>
      </div>

      <p className="mt-8 text-xs text-muted">{invoice.taxNote}</p>
      <p className="mt-2 text-xs text-muted">
        Documento generado con FlowDesk (prototipo — datos de ejemplo).
      </p>

      {/* Pie promocional: mecanismo de difusión (sección 5.1 del
          contexto). Se retira solo cuando el usuario tenga un plan
          de pago — lee el estado real de suscripción. */}
      {shouldShowPromoFooter(subscription) && (
        <p className="mt-10 border-t border-line pt-4 text-center text-xs text-muted">
          Hecho con{" "}
          <a
            href={appUrl()}
            className="font-semibold text-brand-deep no-underline"
          >
            FlowDesk<span className="text-accent">.</span>
          </a>{" "}
          — el papeleo, solo.
        </p>
      )}

      {/* Estilos de impresión: solo el documento, en blanco */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #ffffff !important; }
        }
      `}</style>
    </main>
  );
}
