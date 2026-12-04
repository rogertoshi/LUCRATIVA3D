"use client";

import { useActionState } from "react";
import { saveSettings } from "@/actions/resources";
import { Card, Field, FormMessage, inputCls, SubmitButton } from "./ui";

type Values = {
  businessName: string | null;
  phone: string | null;
  energyCostKwh: number;
  laborHourRate: number;
  failureRatePct: number;
  wastePct: number;
  defaultMarkupPct: number;
  taxPct: number;
  roundPrice: boolean;
  quoteValidDays: number;
  quoteNotes: string | null;
};

export function SettingsForm({ values }: { values: Values }) {
  const [state, action] = useActionState(saveSettings, undefined);
  const v = (k: keyof Values) => (values[k] == null ? "" : String(values[k]));

  return (
    <form action={action} className="space-y-6">
      <Card>
        <h2 className="mb-4 font-semibold">Seu negócio</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do negócio" name="businessName" defaultValue={v("businessName")} hint="Aparece no orçamento enviado ao cliente" />
          <Field label="Telefone / WhatsApp" name="phone" defaultValue={v("phone")} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Custos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tarifa de energia" name="energyCostKwh" inputMode="decimal" suffix="R$/kWh" defaultValue={v("energyCostKwh")}
            hint="Valor total da conta ÷ kWh consumidos (com impostos e bandeira)" />
          <Field label="Valor da sua hora de trabalho" name="laborHourRate" inputMode="decimal" suffix="R$/h" defaultValue={v("laborHourRate")}
            hint="Usado no tempo de preparação e acabamento" />
          <Field label="Desperdício de filamento" name="wastePct" inputMode="decimal" suffix="%" defaultValue={v("wastePct")}
            hint="Purga, brim, linha de teste, sobras do carretel" />
          <Field label="Taxa de falha padrão" name="failureRatePct" inputMode="decimal" suffix="%" defaultValue={v("failureRatePct")}
            hint="A cada 100 impressões, quantas dão errado?" />
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Preço</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Markup padrão" name="defaultMarkupPct" inputMode="decimal" suffix="%" defaultValue={v("defaultMarkupPct")}
            hint="100% = vender pelo dobro do custo (antes de taxas e impostos)" />
          <Field label="Impostos sobre a venda" name="taxPct" inputMode="decimal" suffix="%" defaultValue={v("taxPct")}
            hint="MEI: 0% (paga o DAS fixo) · Simples Nacional: a partir de 4%" />
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="roundPrice" defaultChecked={values.roundPrice} className="h-4 w-4 accent-brand-600" />
            Arredondar preços para final ,90 (ex.: R$ 23,12 → R$ 23,90)
          </label>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Orçamento para o cliente</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Validade do orçamento" name="quoteValidDays" inputMode="numeric" suffix="dias" defaultValue={v("quoteValidDays")} />
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">Texto padrão no rodapé</span>
            <textarea name="quoteNotes" rows={3} className={inputCls} defaultValue={v("quoteNotes")}
              placeholder="Ex.: Pagamento via Pix. Prazo de produção de 3 a 5 dias úteis após a confirmação." />
          </label>
        </div>
      </Card>

      <FormMessage state={state} />
      <SubmitButton>Salvar configurações</SubmitButton>
    </form>
  );
}
