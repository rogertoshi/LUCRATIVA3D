import Link from "next/link";
import { QuoteTable } from "@/components/quote-table";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/plans";

export const metadata = { title: "Início" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ bemvindo?: string }> }) {
  const user = await requireUser();
  const { bemvindo } = await searchParams;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [monthCount, approved, recent] = await Promise.all([
    db.quote.count({ where: { userId: user.id, createdAt: { gte: monthStart } } }),
    db.quote.aggregate({
      where: { userId: user.id, status: "APPROVED", createdAt: { gte: monthStart } },
      _sum: { totalPrice: true },
      _count: true,
    }),
    db.quote.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const limit = PLAN_LIMITS[user.plan].quotesPerMonth;

  return (
    <div className="space-y-8">
      {bemvindo && (
        <div className="rounded-xl border border-brand-100 bg-brand-50 p-5">
          <h2 className="font-semibold text-brand-700">Bem-vindo(a), {user.name.split(" ")[0]}!</h2>
          <p className="mt-1 text-sm text-slate-700">
            Criamos uma impressora, dois filamentos e os canais de venda mais comuns com valores de exemplo. Para os preços
            saírem certos, ajuste com os seus dados:
          </p>
          <ol className="mt-3 list-inside list-decimal space-y-1 text-sm text-slate-700">
            <li><Link className="font-medium text-brand-700 underline" href="/app/impressoras">Sua impressora</Link>: consumo e valor pago</li>
            <li><Link className="font-medium text-brand-700 underline" href="/app/filamentos">Seus filamentos</Link>: preço do carretel</li>
            <li><Link className="font-medium text-brand-700 underline" href="/app/configuracoes">Configurações</Link>: tarifa de energia, valor da sua hora e impostos</li>
          </ol>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Olá, {user.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-500">Resumo deste mês</p>
        </div>
        <Link href="/app/calcular" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          + Nova precificação
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Orçamentos no mês" value={String(monthCount)} hint={Number.isFinite(limit) ? `de ${limit} no plano ${PLAN_LIMITS[user.plan].label}` : "ilimitado"} />
        <Stat label="Aprovados no mês" value={String(approved._count)} />
        <Stat label="Vendido (aprovados)" value={money(approved._sum.totalPrice ?? 0)} />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Últimos orçamentos</h2>
          <Link href="/app/orcamentos" className="text-sm text-brand-700 hover:underline">Ver todos</Link>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Nenhum orçamento ainda. <Link href="/app/calcular" className="font-medium text-brand-700">Faça a primeira precificação</Link>.
          </div>
        ) : (
          <QuoteTable quotes={recent} />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
