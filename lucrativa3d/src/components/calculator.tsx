"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { saveQuote } from "@/actions/quotes";
import { decimal, money } from "@/lib/format";
import { parseGcodeFile } from "@/lib/gcode";
import { calculatePrice } from "@/lib/pricing";
import { buildPricingInput, filamentLabel, type Catalog, type QuoteForm } from "@/lib/quote-input";
import { btn, Card, cx, inputCls } from "./ui";

type Num = string; // campos numéricos ficam como texto enquanto o usuário digita
interface MaterialRow { key: number; filamentId: string; grams: Num }

const toNum = (s: Num) => {
  const v = Number(String(s).replace(",", "."));
  return Number.isFinite(v) && v >= 0 ? v : 0;
};

export function Calculator({ catalog, initial }: { catalog: Catalog; initial?: QuoteForm }) {
  const router = useRouter();
  const { printers, filaments, channels, settings } = catalog;
  const firstFilament = filaments[0]?.id ?? "";

  const [title, setTitle] = useState(initial?.title ?? "");
  const [clientName, setClientName] = useState(initial?.clientName ?? "");
  const [clientPhone, setClientPhone] = useState(initial?.clientPhone ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [printerId, setPrinterId] = useState(initial?.printerId ?? printers[0]?.id ?? "");
  const [channelId, setChannelId] = useState(initial?.channelId ?? channels[0]?.id ?? "");
  const initHours = initial?.printHours ?? 0;
  const [hours, setHours] = useState<Num>(initHours ? String(Math.floor(initHours)) : "");
  const [minutes, setMinutes] = useState<Num>(initHours ? String(Math.round((initHours % 1) * 60)) : "");
  const [quantity, setQuantity] = useState<Num>(String(initial?.quantity ?? 1));
  const nextKey = useRef(100);
  const [materials, setMaterials] = useState<MaterialRow[]>(
    initial?.materials.map((m, i) => ({ key: i, filamentId: m.filamentId, grams: String(m.grams) })) ?? [
      { key: 0, filamentId: firstFilament, grams: "" },
    ],
  );
  const [prepMinutes, setPrepMinutes] = useState<Num>(String(initial?.prepMinutes ?? 10));
  const [postMinutes, setPostMinutes] = useState<Num>(String(initial?.postMinutes ?? 5));
  const [extrasCost, setExtrasCost] = useState<Num>(String(initial?.extrasCost ?? 0));
  const [markupPct, setMarkupPct] = useState<Num>(String(initial?.markupPct ?? settings.defaultMarkupPct));
  const [failureRatePct, setFailureRatePct] = useState<Num>(String(initial?.failureRatePct ?? settings.failureRatePct));

  const [gcodeMsg, setGcodeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const form: QuoteForm = {
    title: title.trim(),
    clientName,
    clientPhone,
    notes,
    quantity: Math.max(1, Math.floor(toNum(quantity)) || 1),
    printHours: toNum(hours) + toNum(minutes) / 60,
    printerId,
    channelId,
    materials: materials.map((m) => ({ filamentId: m.filamentId, grams: toNum(m.grams) })),
    prepMinutes: toNum(prepMinutes),
    postMinutes: toNum(postMinutes),
    extrasCost: toNum(extrasCost),
    markupPct: toNum(markupPct),
    failureRatePct: Math.min(90, toNum(failureRatePct)),
  };

  const formKey = JSON.stringify(form);
  const { result, byChannel } = useMemo(() => {
    const input = buildPricingInput(form, catalog);
    return {
      result: input ? calculatePrice(input) : null,
      byChannel: channels.map((c) => {
        const i = buildPricingInput(form, catalog, c.id);
        return { channel: c, r: i ? calculatePrice(i) : null };
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formKey, catalog]);

  async function handleFile(file: File) {
    setGcodeMsg(null);
    if (/\.3mf$/i.test(file.name)) {
      setGcodeMsg({ ok: false, text: "Arquivos .3mf ainda não são suportados. No fatiador, use “Exportar G-code” e envie o .gcode." });
      return;
    }
    try {
      const info = await parseGcodeFile(file);
      if (!info.printHours && !info.totalGrams) {
        setGcodeMsg({ ok: false, text: "Não encontrei tempo nem peso nesse arquivo. Preencha manualmente." });
        return;
      }
      if (info.printHours) {
        const totalMin = Math.round(info.printHours * 60);
        setHours(String(Math.floor(totalMin / 60)));
        setMinutes(String(totalMin % 60));
      }
      const grams = info.gramsPerFilament?.length ? info.gramsPerFilament : info.totalGrams ? [info.totalGrams] : [];
      if (grams.length) {
        setMaterials((prev) =>
          grams.map((g, i) => ({
            key: nextKey.current++,
            filamentId: prev[i]?.filamentId ?? filaments[i]?.id ?? prev[0]?.filamentId ?? firstFilament,
            grams: String(+g.toFixed(2)),
          })),
        );
      }
      if (!title) setTitle(file.name.replace(/\.(gcode|gco|g|bgcode)$/i, "").replace(/[_-]+/g, " "));
      const parts = [
        info.slicer && `Fatiador: ${info.slicer}`,
        info.printHours && `${decimal(info.printHours)} h`,
        info.totalGrams && `${decimal(info.totalGrams)} g${grams.length > 1 ? ` em ${grams.length} filamentos` : ""}`,
      ].filter(Boolean);
      setGcodeMsg({ ok: true, text: `Importado: ${parts.join(" · ")}` });
    } catch {
      setGcodeMsg({ ok: false, text: "Não foi possível ler o arquivo." });
    }
  }

  function save() {
    setError(null);
    if (!form.title) return setError("Dê um nome para a peça antes de salvar.");
    startSaving(async () => {
      const res = await saveQuote(form);
      if (res.ok) router.push(`/app/orcamentos/${res.id}`);
      else setError(res.error);
    });
  }

  if (!printers.length || !filaments.length || !channels.length) {
    return (
      <Card>
        <p className="text-sm text-slate-600">
          Para precificar, cadastre pelo menos uma{" "}
          {!printers.length && <Link className="font-medium text-brand-700" href="/app/impressoras">impressora</Link>}
          {!filaments.length && <> <Link className="font-medium text-brand-700" href="/app/filamentos">filamento</Link></>}
          {!channels.length && <> <Link className="font-medium text-brand-700" href="/app/canais">canal de venda</Link></>}.
        </p>
      </Card>
    );
  }

  const label = "mb-1 block text-sm font-medium text-slate-700";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {/* Arquivo */}
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) handleFile(f);
          }}
          className={cx(
            "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition",
            dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-white hover:border-brand-500",
          )}
        >
          <span className="text-sm font-medium text-slate-700">Arraste o G-code aqui ou clique para escolher</span>
          <span className="mt-1 text-xs text-slate-500">
            Bambu Studio, OrcaSlicer, PrusaSlicer, Cura · o tempo e o peso são preenchidos automaticamente
          </span>
          <input
            type="file"
            accept=".gcode,.gco,.g,.3mf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
        {gcodeMsg && (
          <p className={cx("-mt-3 rounded-lg px-3 py-2 text-sm", gcodeMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
            {gcodeMsg.text}
          </p>
        )}

        <Card>
          <h2 className="mb-4 font-semibold">Peça e cliente</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={label}>Nome da peça *</span>
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Vaso geométrico 15 cm" />
            </label>
            <label>
              <span className={label}>Cliente</span>
              <input className={inputCls} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Opcional" />
            </label>
            <label>
              <span className={label}>WhatsApp do cliente</span>
              <input className={inputCls} value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="Opcional" />
            </label>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Impressão</h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <label className="sm:col-span-2">
              <span className={label}>Impressora</span>
              <select className={inputCls} value={printerId} onChange={(e) => setPrinterId(e.target.value)}>
                {printers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2">
              <span className={label}>Tempo de impressão</span>
              <div className="flex gap-2">
                <NumInput value={hours} onChange={setHours} suffix="h" />
                <NumInput value={minutes} onChange={setMinutes} suffix="min" />
              </div>
            </div>
            <label className="sm:col-span-2">
              <span className={label}>Peças nesta impressão</span>
              <NumInput value={quantity} onChange={setQuantity} suffix="un." />
              <span className="mt-1 block text-xs text-slate-500">Ex.: 6 chaveiros na mesma mesa. O preço sai por unidade.</span>
            </label>
          </div>

          <div className="mt-6">
            <span className={label}>Filamentos (peso total do trabalho)</span>
            <div className="space-y-2">
              {materials.map((m, idx) => (
                <div key={m.key} className="flex gap-2">
                  <select
                    className={inputCls}
                    value={m.filamentId}
                    onChange={(e) => setMaterials((rows) => rows.map((r) => (r.key === m.key ? { ...r, filamentId: e.target.value } : r)))}
                  >
                    {filaments.map((f) => <option key={f.id} value={f.id}>{filamentLabel(f)} ({money((f.spoolPrice / f.spoolWeightG) * 1000)}/kg)</option>)}
                  </select>
                  <div className="w-32 shrink-0">
                    <NumInput
                      value={m.grams}
                      onChange={(v) => setMaterials((rows) => rows.map((r) => (r.key === m.key ? { ...r, grams: v } : r)))}
                      suffix="g"
                    />
                  </div>
                  {materials.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remover filamento ${idx + 1}`}
                      className={btn.ghost}
                      onClick={() => setMaterials((rows) => rows.filter((r) => r.key !== m.key))}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="mt-2 text-sm font-medium text-brand-700 hover:underline"
              onClick={() => setMaterials((rows) => [...rows, { key: nextKey.current++, filamentId: firstFilament, grams: "" }])}
            >
              + Adicionar outra cor/filamento
            </button>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Trabalho manual e extras</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label>
              <span className={label}>Preparação</span>
              <NumInput value={prepMinutes} onChange={setPrepMinutes} suffix="min" />
              <span className="mt-1 block text-xs text-slate-500">Fatiar, preparar a mesa, retirar a peça</span>
            </label>
            <label>
              <span className={label}>Acabamento</span>
              <NumInput value={postMinutes} onChange={setPostMinutes} suffix="min" />
              <span className="mt-1 block text-xs text-slate-500">Remover suporte, lixar, pintar, montar</span>
            </label>
            <label>
              <span className={label}>Extras</span>
              <NumInput value={extrasCost} onChange={setExtrasCost} suffix="R$" />
              <span className="mt-1 block text-xs text-slate-500">Embalagem, ímãs, argolas, tinta…</span>
            </label>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Preço</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label>
              <span className={label}>Canal de venda</span>
              <select className={inputCls} value={channelId} onChange={(e) => setChannelId(e.target.value)}>
                {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>
              <span className={label}>Markup (lucro sobre o custo)</span>
              <NumInput value={markupPct} onChange={setMarkupPct} suffix="%" />
            </label>
            <label>
              <span className={label}>Taxa de falha</span>
              <NumInput value={failureRatePct} onChange={setFailureRatePct} suffix="%" />
            </label>
          </div>
          <label className="mt-4 block">
            <span className={label}>Observações para o cliente</span>
            <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: cor a combinar, prazo de 3 dias úteis" />
          </label>
        </Card>
      </div>

      {/* Barra fixa no celular: preço sempre visível */}
      {result && !result.invalid && (
        <a href="#resumo" className="no-print fixed inset-x-0 bottom-0 z-10 flex items-center justify-between border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden">
          <span className="text-sm text-slate-500">Preço sugerido{form.quantity > 1 ? " (un.)" : ""}</span>
          <span className="text-xl font-bold">{money(result.unitPrice)}</span>
        </a>
      )}

      {/* Resumo */}
      <div id="resumo" className="pb-16 lg:sticky lg:top-8 lg:self-start lg:pb-0">
        <Summary result={result} quantity={form.quantity} byChannel={byChannel} selectedChannelId={channelId} onPickChannel={setChannelId} />
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="button" onClick={save} disabled={saving || !result || result.invalid} className={cx(btn.primary, "mt-3 w-full py-3")}>
          {saving ? "Salvando…" : "Salvar orçamento"}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          Energia {money(settings.energyCostKwh)}/kWh · mão de obra {money(settings.laborHourRate)}/h · desperdício {decimal(settings.wastePct)}% ·
          impostos {decimal(settings.taxPct)}% · <Link href="/app/configuracoes" className="underline">alterar</Link>
        </p>
      </div>
    </div>
  );
}

function NumInput({ value, onChange, suffix }: { value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <span className="relative block w-full">
      <input
        inputMode="decimal"
        className={cx(inputCls, suffix && "pr-11")}
        value={value}
        placeholder="0"
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">{suffix}</span>}
    </span>
  );
}

type Result = ReturnType<typeof calculatePrice>;

function Summary({
  result,
  quantity,
  byChannel,
  selectedChannelId,
  onPickChannel,
}: {
  result: Result | null;
  quantity: number;
  byChannel: { channel: { id: string; name: string }; r: Result | null }[];
  selectedChannelId: string;
  onPickChannel: (id: string) => void;
}) {
  if (!result) return <Card><p className="text-sm text-slate-500">Preencha os dados para ver o preço.</p></Card>;
  if (result.invalid) {
    return <Card><p className="text-sm text-red-600">Taxa do canal + impostos somam 100% ou mais. Revise o canal ou os impostos.</p></Card>;
  }

  const rows: [string, number][] = [
    ["Filamento", result.materialCost],
    ["Energia", result.energyCost],
    ["Desgaste da impressora", result.depreciationCost],
    ["Manutenção", result.maintenanceCost],
    ["Mão de obra", result.laborCost],
    ["Extras", result.extrasCost],
    ["Reserva para falhas", result.failureCost],
  ];

  return (
    <div className="space-y-4">
      <Card className="border-brand-500/40">
        <p className="text-sm text-slate-500">Preço sugerido {quantity > 1 ? "por unidade" : ""}</p>
        <p className="text-4xl font-bold tracking-tight text-slate-900">{money(result.unitPrice)}</p>
        {quantity > 1 && <p className="text-sm text-slate-500">{quantity} un. = {money(result.totalPrice)}</p>}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg bg-slate-50 p-2">
            <p className="text-slate-500">Custo</p>
            <p className="font-semibold text-slate-900">{money(result.unitCost)}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2">
            <p className="text-slate-500">Taxas + impostos</p>
            <p className="font-semibold text-slate-900">{money(result.unitFees + result.unitTaxes)}</p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-2">
            <p className="text-emerald-700">Lucro</p>
            <p className="font-semibold text-emerald-700">{money(result.unitProfit)}</p>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">Margem líquida: {decimal(result.netMarginPct)}% do preço</p>
      </Card>

      <Card>
        <h3 className="mb-3 text-sm font-semibold">De onde vem o custo{quantity > 1 ? ` (${quantity} un.)` : ""}</h3>
        <dl className="space-y-1.5 text-sm">
          {rows.filter(([, v]) => v > 0).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2">
              <dt className="flex-1 text-slate-600">{k}</dt>
              <div className="h-1.5 w-16 overflow-hidden rounded bg-slate-100">
                <div className="h-full bg-brand-500" style={{ width: `${result.totalCost ? (v / result.totalCost) * 100 : 0}%` }} />
              </div>
              <dd className="w-20 text-right tabular-nums">{money(v)}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-slate-100 pt-1.5 font-semibold">
            <dt>Custo total</dt>
            <dd className="tabular-nums">{money(result.totalCost)}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h3 className="mb-1 text-sm font-semibold">Mesmo lucro em cada canal</h3>
        <p className="mb-3 text-xs text-slate-500">Toque para escolher o canal do orçamento</p>
        <div className="space-y-1">
          {byChannel.map(({ channel, r }) => (
            <button
              key={channel.id}
              type="button"
              onClick={() => onPickChannel(channel.id)}
              className={cx(
                "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm",
                channel.id === selectedChannelId ? "bg-brand-50 font-medium text-brand-700" : "hover:bg-slate-50",
              )}
            >
              <span className="truncate pr-2">{channel.name}</span>
              <span className="tabular-nums">{r && !r.invalid ? money(r.unitPrice) : "n/d"}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
