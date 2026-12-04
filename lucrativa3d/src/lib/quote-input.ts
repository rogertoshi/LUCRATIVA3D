// Monta a entrada do motor de cálculo a partir do formulário + cadastros do usuário.
// Usado no navegador (cálculo ao vivo) e no servidor (recalcula ao salvar).
import { z } from "zod";
import type { PricingInput } from "./pricing";

export const quoteFormSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome para a peça/orçamento").max(120),
  clientName: z.string().trim().max(120).optional().default(""),
  clientPhone: z.string().trim().max(40).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  quantity: z.number().int().min(1).max(100000),
  printHours: z.number().min(0).max(10000),
  printerId: z.string().min(1, "Escolha a impressora"),
  channelId: z.string().min(1, "Escolha o canal de venda"),
  materials: z
    .array(z.object({ filamentId: z.string().min(1, "Escolha o filamento"), grams: z.number().min(0).max(100000) }))
    .min(1, "Adicione ao menos um filamento"),
  prepMinutes: z.number().min(0).max(100000),
  postMinutes: z.number().min(0).max(100000),
  extrasCost: z.number().min(0).max(1000000),
  markupPct: z.number().min(0).max(10000),
  failureRatePct: z.number().min(0).max(90),
});
export type QuoteForm = z.infer<typeof quoteFormSchema>;

export interface PrinterData {
  id: string;
  name: string;
  powerWatts: number;
  purchasePrice: number;
  lifespanHours: number;
  maintenancePerHour: number;
}
export interface FilamentData {
  id: string;
  name: string;
  material: string;
  color: string | null;
  spoolPrice: number;
  spoolWeightG: number;
}
export interface ChannelData {
  id: string;
  name: string;
  feePct: number;
  fixedFee: number;
}
export interface SettingsData {
  energyCostKwh: number;
  laborHourRate: number;
  failureRatePct: number;
  wastePct: number;
  defaultMarkupPct: number;
  taxPct: number;
  roundPrice: boolean;
}
export interface Catalog {
  printers: PrinterData[];
  filaments: FilamentData[];
  channels: ChannelData[];
  settings: SettingsData;
}

export const filamentLabel = (f: FilamentData) => [f.name, f.color].filter(Boolean).join(" · ");

/** Retorna null se impressora/filamento/canal não existirem no catálogo. */
export function buildPricingInput(form: QuoteForm, catalog: Catalog, channelId = form.channelId): PricingInput | null {
  const printer = catalog.printers.find((p) => p.id === form.printerId);
  const channel = catalog.channels.find((c) => c.id === channelId);
  if (!printer || !channel) return null;

  const materials = [];
  for (const m of form.materials) {
    const f = catalog.filaments.find((x) => x.id === m.filamentId);
    if (!f) return null;
    materials.push({ filamentId: f.id, name: filamentLabel(f), grams: m.grams, spoolPrice: f.spoolPrice, spoolWeightG: f.spoolWeightG });
  }

  const s = catalog.settings;
  return {
    quantity: form.quantity,
    printHours: form.printHours,
    materials,
    printer: {
      name: printer.name,
      powerWatts: printer.powerWatts,
      purchasePrice: printer.purchasePrice,
      lifespanHours: printer.lifespanHours,
      maintenancePerHour: printer.maintenancePerHour,
    },
    energyCostKwh: s.energyCostKwh,
    wastePct: s.wastePct,
    failureRatePct: form.failureRatePct,
    laborHourRate: s.laborHourRate,
    prepMinutes: form.prepMinutes,
    postMinutes: form.postMinutes,
    extrasCost: form.extrasCost,
    markupPct: form.markupPct,
    taxPct: s.taxPct,
    channel: { name: channel.name, feePct: channel.feePct, fixedFee: channel.fixedFee },
    roundPrice: s.roundPrice,
  };
}
