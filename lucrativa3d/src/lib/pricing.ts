/**
 * Motor de precificação de impressão 3D (FDM).
 *
 * Função pura: recebe todas as entradas e devolve o detalhamento de custos
 * e o preço sugerido. Sem acesso a banco, para ser usada tanto no navegador
 * (cálculo ao vivo) quanto no servidor (ao salvar o orçamento).
 *
 * Convenções: valores em R$, percentuais como número (10 = 10%).
 */

export interface MaterialInput {
  filamentId?: string;
  name: string;
  grams: number; // peso da peça (do fatiador), para o trabalho inteiro
  spoolPrice: number; // R$ do carretel
  spoolWeightG: number; // g do carretel
}

export interface PrinterInput {
  name: string;
  powerWatts: number;
  purchasePrice: number;
  lifespanHours: number;
  maintenancePerHour: number;
}

export interface ChannelInput {
  name: string;
  feePct: number;
  fixedFee: number;
}

export interface PricingInput {
  /** Peças produzidas neste trabalho (ex.: 6 chaveiros na mesma mesa). */
  quantity: number;
  printHours: number;
  materials: MaterialInput[];
  printer: PrinterInput;
  energyCostKwh: number;
  wastePct: number;
  failureRatePct: number;
  laborHourRate: number;
  prepMinutes: number; // fatiar, preparar mesa, retirar peça
  postMinutes: number; // remover suporte, lixar, pintar, montar
  extrasCost: number; // embalagem, ímãs, parafusos, tinta... (trabalho inteiro)
  markupPct: number;
  taxPct: number;
  channel: ChannelInput;
  roundPrice: boolean;
}

export interface MaterialBreakdown {
  name: string;
  grams: number;
  gramsWithWaste: number;
  pricePerKg: number;
  cost: number;
}

export interface PricingResult {
  materials: MaterialBreakdown[];
  materialCost: number;
  energyKwh: number;
  energyCost: number;
  depreciationCost: number;
  maintenanceCost: number;
  laborCost: number;
  extrasCost: number;
  failureCost: number;
  /** Custo total do trabalho (todas as peças). */
  totalCost: number;
  unitCost: number;
  /** Preço de venda por unidade no canal escolhido. */
  unitPrice: number;
  totalPrice: number;
  /** Por unidade */
  unitFees: number;
  unitTaxes: number;
  unitProfit: number;
  /** Lucro líquido / preço de venda (%) */
  netMarginPct: number;
  /** Preço inviável: taxas + impostos >= 100% */
  invalid: boolean;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pct = (n: number) => (Number.isFinite(n) ? n : 0) / 100;
const num = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Arredonda para cima para o próximo valor terminado em ,90 (ex.: 23,12 → 23,90). */
export function roundToNinety(price: number): number {
  if (price <= 0) return 0;
  const base = Math.floor(price);
  const candidate = base + 0.9;
  return r2(candidate >= price - 1e-9 ? candidate : base + 1.9);
}

/**
 * Preço que cobre custo + markup depois de pagar taxa do canal e impostos:
 *   preço = (custo × (1 + markup) + taxaFixa) / (1 − taxa% − imposto%)
 */
export function priceForChannel(
  unitCost: number,
  markupPct: number,
  taxPct: number,
  channel: ChannelInput,
  roundPrice: boolean,
) {
  const variable = pct(channel.feePct) + pct(taxPct);
  if (variable >= 1) {
    return { unitPrice: 0, unitFees: 0, unitTaxes: 0, unitProfit: 0, netMarginPct: 0, invalid: true };
  }
  let price = (unitCost * (1 + pct(markupPct)) + num(channel.fixedFee)) / (1 - variable);
  price = roundPrice ? roundToNinety(price) : r2(price);
  const unitFees = r2(price * pct(channel.feePct) + num(channel.fixedFee));
  const unitTaxes = r2(price * pct(taxPct));
  const unitProfit = r2(price - unitFees - unitTaxes - unitCost);
  return {
    unitPrice: price,
    unitFees,
    unitTaxes,
    unitProfit,
    netMarginPct: price > 0 ? r2((unitProfit / price) * 100) : 0,
    invalid: false,
  };
}

export function calculatePrice(input: PricingInput): PricingResult {
  const quantity = Math.max(1, Math.floor(input.quantity || 1));
  const hours = num(input.printHours);
  const waste = 1 + pct(num(input.wastePct));

  const materials: MaterialBreakdown[] = input.materials.map((m) => {
    const pricePerKg = num(m.spoolWeightG) > 0 ? (num(m.spoolPrice) / m.spoolWeightG) * 1000 : 0;
    const gramsWithWaste = num(m.grams) * waste;
    return {
      name: m.name,
      grams: num(m.grams),
      gramsWithWaste: r2(gramsWithWaste),
      pricePerKg: r2(pricePerKg),
      cost: (gramsWithWaste / 1000) * pricePerKg,
    };
  });
  const materialCost = materials.reduce((s, m) => s + m.cost, 0);

  const energyKwh = (num(input.printer.powerWatts) / 1000) * hours;
  const energyCost = energyKwh * num(input.energyCostKwh);

  const lifespan = num(input.printer.lifespanHours);
  const depreciationCost = lifespan > 0 ? (num(input.printer.purchasePrice) / lifespan) * hours : 0;
  const maintenanceCost = num(input.printer.maintenancePerHour) * hours;

  const laborCost = ((num(input.prepMinutes) + num(input.postMinutes)) / 60) * num(input.laborHourRate);
  const extrasCost = num(input.extrasCost);

  // Uma impressão que falha desperdiça filamento, energia e tempo de máquina.
  const failureCost =
    (materialCost + energyCost + depreciationCost + maintenanceCost) * pct(num(input.failureRatePct));

  const totalCost =
    materialCost + energyCost + depreciationCost + maintenanceCost + laborCost + extrasCost + failureCost;
  const unitCost = totalCost / quantity;

  const priced = priceForChannel(unitCost, num(input.markupPct), num(input.taxPct), input.channel, input.roundPrice);

  return {
    materials: materials.map((m) => ({ ...m, cost: r2(m.cost) })),
    materialCost: r2(materialCost),
    energyKwh: r2(energyKwh),
    energyCost: r2(energyCost),
    depreciationCost: r2(depreciationCost),
    maintenanceCost: r2(maintenanceCost),
    laborCost: r2(laborCost),
    extrasCost: r2(extrasCost),
    failureCost: r2(failureCost),
    totalCost: r2(totalCost),
    unitCost: r2(unitCost),
    ...priced,
    totalPrice: r2(priced.unitPrice * quantity),
  };
}
