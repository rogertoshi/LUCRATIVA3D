import type { QuoteStatus } from "@prisma/client";
import Link from "next/link";
import { QuoteTable } from "@/components/quote-table";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Orçamentos" };

const FILTERS = Object.keys(STATUS_LABEL) as QuoteStatus[];

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = FILTERS.includes(sp.status as QuoteStatus) ? (sp.status as QuoteStatus) : undefined;
  const q = sp.q?.trim();

  const quotes = await db.quote.findMany({
    where: {
      userId: user.id,
      status,
      ...(q && {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { clientName: { contains: q, mode: "insensitive" as const } },
        ],
      }),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const href = (s?: QuoteStatus) => {
    const p = new URLSearchParams();
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    return `/app/orcamentos${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Orçamentos"
        action={
          <Link href="/app/calcular" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + Nova precificação
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[undefined, ...FILTERS].map((s) => (
          <Link
            key={s ?? "all"}
            href={href(s)}
            className={`rounded-full px-3 py-1 text-sm ${status === s ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
          >
            {s ? STATUS_LABEL[s] : "Todos"}
          </Link>
        ))}
        <form className="ml-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar peça ou cliente"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-500"
          />
        </form>
      </div>
      {quotes.length ? (
        <QuoteTable quotes={quotes} />
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Nenhum orçamento encontrado.</p>
      )}
    </>
  );
}
