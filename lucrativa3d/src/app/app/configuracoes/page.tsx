import { logout } from "@/actions/auth";
import { SettingsForm } from "@/components/settings-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/plans";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const user = await requireUser();
  const s = await db.settings.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });

  return (
    <div className="max-w-3xl">
      <PageHeader title="Configurações" description="Valores padrão usados em todas as precificações." />
      <SettingsForm
        values={{
          businessName: user.businessName,
          phone: user.phone,
          energyCostKwh: s.energyCostKwh,
          laborHourRate: s.laborHourRate,
          failureRatePct: s.failureRatePct,
          wastePct: s.wastePct,
          defaultMarkupPct: s.defaultMarkupPct,
          taxPct: s.taxPct,
          roundPrice: s.roundPrice,
          quoteValidDays: s.quoteValidDays,
          quoteNotes: s.quoteNotes,
        }}
      />

      <div className="mt-10 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Plano e conta</h2>
        <p className="mt-1 text-sm text-slate-600">
          Você está no plano <strong>{PLAN_LIMITS[user.plan].label}</strong>
          {user.plan === "FREE" && <> ({PLAN_LIMITS.FREE.quotesPerMonth} orçamentos/mês, {PLAN_LIMITS.FREE.printers} impressora)</>}.
        </p>
        {user.plan === "FREE" && (
          <p className="mt-2 text-sm text-slate-500">
            Plano Pro por {money(PLAN_LIMITS.PRO.priceMonthly)}/mês: em breve com pagamento por Pix e cartão.
          </p>
        )}
        <form action={logout} className="mt-4">
          <button className="text-sm text-red-600 hover:underline">Sair da conta</button>
        </form>
      </div>
    </div>
  );
}
