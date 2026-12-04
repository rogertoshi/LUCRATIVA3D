import { notFound } from "next/navigation";
import Link from "next/link";
import { QuoteActions } from "@/components/quote-actions";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateBR, decimal, hoursLabel, money } from "@/lib/format";
import type { PricingInput, PricingResult } from "@/lib/pricing";

export const metadata = { title: "Orçamento" };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const [quote, settings] = await Promise.all([
    db.quote.findFirst({ where: { id, userId: user.id } }),
    db.settings.findUnique({ where: { userId: user.id } }),
  ]);
  if (!quote) notFound();

  const { pricing } = quote.inputs as unknown as { pricing: PricingInput };
  const r = quote.result as unknown as PricingResult;
  const validDays = settings?.quoteValidDays ?? 7;
  const validUntil = new Date(quote.createdAt.getTime() + validDays * 86400000);
  const business = user.businessName || user.name;

  const whatsappText = [
    `Olá${quote.clientName ? `, ${quote.clientName}` : ""}! Segue o orçamento #${quote.number} de ${business}:`,
    ``,
    `*${quote.title}*`,
    quote.quantity > 1
      ? `${quote.quantity} un. × ${money(quote.unitPrice)} = *${money(quote.totalPrice)}*`
      : `Valor: *${money(quote.totalPrice)}*`,
    quote.notes ? `\n${quote.notes}` : "",
    `\nVálido até ${dateBR(validUntil)}.`,
  ].join("\n");

  const costRows: [string, number, string?][] = [
    ...r.materials.map((m) => [`Filamento: ${m.name}`, m.cost, `${decimal(m.gramsWithWaste)} g × ${money(m.pricePerKg)}/kg`] as [string, number, string]),
    ["Energia", r.energyCost, `${decimal(r.energyKwh)} kWh`],
    ["Desgaste da impressora", r.depreciationCost, pricing.printer.name],
    ["Manutenção", r.maintenanceCost],
    ["Mão de obra", r.laborCost, `${decimal(pricing.prepMinutes + pricing.postMinutes)} min`],
    ["Extras", r.extrasCost],
    ["Reserva para falhas", r.failureCost, `${decimal(pricing.failureRatePct)}%`],
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/app/orcamentos" className="text-sm text-slate-500 hover:text-slate-900">← Orçamentos</Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-semibold tracking-tight">
            #{quote.number} {quote.title} <StatusBadge status={quote.status} />
          </h1>
        </div>
        <QuoteActions id={quote.id} status={quote.status} whatsappText={whatsappText} clientPhone={quote.clientPhone} />
      </div>

      {/* Documento para o cliente (é o que sai na impressão/PDF) */}
      <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xl font-bold">{business}</p>
            {user.phone && <p className="text-sm text-slate-500">{user.phone}</p>}
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          <div className="text-right text-sm">
            <p className="text-lg font-semibold">Orçamento #{quote.number}</p>
            <p className="text-slate-500">Emitido em {dateBR(quote.createdAt)}</p>
            <p className="text-slate-500">Válido até {dateBR(validUntil)}</p>
          </div>
        </div>
        {quote.clientName && (
          <p className="mt-6 text-sm">
            <span className="text-slate-500">Cliente:</span> <span className="font-medium">{quote.clientName}</span>
            {quote.clientPhone && <span className="text-slate-500"> · {quote.clientPhone}</span>}
          </p>
        )}
        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2">Descrição</th>
              <th className="py-2 text-right">Qtd.</th>
              <th className="py-2 text-right">Valor un.</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              <td className="py-3">
                <p className="font-medium">{quote.title}</p>
                <p className="text-xs text-slate-500">
                  Impressão 3D em {pricing.materials.map((m) => m.name).join(" + ")}
                </p>
              </td>
              <td className="py-3 text-right tabular-nums">{quote.quantity}</td>
              <td className="py-3 text-right tabular-nums">{money(quote.unitPrice)}</td>
              <td className="py-3 text-right font-medium tabular-nums">{money(quote.totalPrice)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="pt-4 text-right font-semibold">Total</td>
              <td className="pt-4 text-right text-lg font-bold tabular-nums">{money(quote.totalPrice)}</td>
            </tr>
          </tfoot>
        </table>
        {(quote.notes || settings?.quoteNotes) && (
          <div className="mt-8 space-y-2 whitespace-pre-line border-t border-slate-200 pt-4 text-sm text-slate-600">
            {quote.notes && <p>{quote.notes}</p>}
            {settings?.quoteNotes && <p>{settings.quoteNotes}</p>}
          </div>
        )}
      </section>

      {/* Análise interna (não aparece na impressão) */}
      <section className="no-print grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Custos do trabalho <span className="text-xs font-normal text-slate-400">(só você vê)</span></h2>
          <dl className="space-y-2 text-sm">
            {costRows.filter(([, v]) => v > 0).map(([k, v, hint]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-slate-600">{k}{hint && <span className="block text-xs text-slate-400">{hint}</span>}</dt>
                <dd className="tabular-nums">{money(v)}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold">
              <dt>Custo total ({quote.quantity} un.)</dt>
              <dd className="tabular-nums">{money(r.totalCost)}</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Resultado por unidade</h2>
          <dl className="space-y-2 text-sm">
            <Row k="Preço de venda" v={money(r.unitPrice)} />
            <Row k="Custo de produção" v={`− ${money(r.unitCost)}`} />
            <Row k={`Taxas do canal (${pricing.channel.name})`} v={`− ${money(r.unitFees)}`} />
            <Row k={`Impostos (${decimal(pricing.taxPct)}%)`} v={`− ${money(r.unitTaxes)}`} />
            <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-emerald-700">
              <dt>Lucro líquido</dt>
              <dd className="tabular-nums">{money(r.unitProfit)} ({decimal(r.netMarginPct)}%)</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            {pricing.printer.name} · {hoursLabel(pricing.printHours)} de impressão · markup {decimal(pricing.markupPct)}%
          </p>
        </div>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-600">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
