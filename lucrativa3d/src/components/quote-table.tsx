import type { Quote } from "@prisma/client";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { dateBR, money } from "@/lib/format";

export function QuoteTable({ quotes }: { quotes: Quote[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Nº</th>
            <th className="px-4 py-3">Peça</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3 text-right">Preço un.</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Data</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {quotes.map((q) => (
            <tr key={q.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 text-slate-500">#{q.number}</td>
              <td className="px-4 py-3 font-medium">
                <Link href={`/app/orcamentos/${q.id}`} className="hover:text-brand-700">{q.title}</Link>
                {q.quantity > 1 && <span className="ml-1 text-xs text-slate-400">×{q.quantity}</span>}
              </td>
              <td className="px-4 py-3 text-slate-600">{q.clientName || "n/d"}</td>
              <td className="px-4 py-3 text-right tabular-nums">{money(q.unitPrice)}</td>
              <td className="px-4 py-3 text-right font-medium tabular-nums">{money(q.totalPrice)}</td>
              <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
              <td className="px-4 py-3 text-slate-500">{dateBR(q.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
