import { describe, expect, it } from "vitest";
import { calculatePrice, priceForChannel, roundToNinety, type PricingInput } from "../pricing";

const base: PricingInput = {
  quantity: 1,
  printHours: 2,
  materials: [{ name: "PLA", grams: 100, spoolPrice: 100, spoolWeightG: 1000 }],
  printer: { name: "A1", powerWatts: 100, purchasePrice: 2500, lifespanHours: 5000, maintenancePerHour: 0.5 },
  energyCostKwh: 1,
  wastePct: 0,
  failureRatePct: 0,
  laborHourRate: 30,
  prepMinutes: 10,
  postMinutes: 20,
  extrasCost: 2,
  markupPct: 100,
  taxPct: 0,
  channel: { name: "Direta", feePct: 0, fixedFee: 0 },
  roundPrice: false,
};

describe("calculatePrice", () => {
  it("soma os custos corretamente", () => {
    const r = calculatePrice(base);
    expect(r.materialCost).toBe(10); // 100 g a R$100/kg
    expect(r.energyCost).toBe(0.2); // 0,1 kW × 2 h × R$1
    expect(r.depreciationCost).toBe(1); // 2500/5000 × 2
    expect(r.maintenanceCost).toBe(1);
    expect(r.laborCost).toBe(15); // 30 min × R$30/h
    expect(r.totalCost).toBe(29.2);
    expect(r.unitPrice).toBe(58.4); // markup 100%
    expect(r.unitProfit).toBe(29.2);
  });

  it("aplica desperdício e taxa de falha", () => {
    const r = calculatePrice({ ...base, wastePct: 10, failureRatePct: 10 });
    expect(r.materialCost).toBe(11);
    // falha sobre material+energia+máquina = (11 + 0,2 + 1 + 1) × 10%
    expect(r.failureCost).toBe(1.32);
  });

  it("divide o custo pela quantidade", () => {
    const r = calculatePrice({ ...base, quantity: 4 });
    expect(r.unitCost).toBe(7.3);
    expect(r.totalPrice).toBeCloseTo(r.unitPrice * 4, 2);
  });

  it("mantém o lucro desejado depois da taxa do marketplace", () => {
    const r = calculatePrice({ ...base, channel: { name: "ML", feePct: 15, fixedFee: 6 } });
    // lucro continua igual ao custo (markup 100%), taxa paga pelo cliente
    expect(r.unitProfit).toBeCloseTo(29.2, 1);
    expect(r.unitFees).toBeCloseTo(r.unitPrice * 0.15 + 6, 1);
  });

  it("marca como inválido quando taxas + impostos >= 100%", () => {
    expect(priceForChannel(10, 50, 50, { name: "x", feePct: 50, fixedFee: 0 }, false).invalid).toBe(true);
  });

  it("ignora valores negativos ou inválidos", () => {
    const r = calculatePrice({ ...base, printHours: -3, extrasCost: NaN });
    expect(r.energyCost).toBe(0);
    expect(r.extrasCost).toBe(0);
  });
});

describe("roundToNinety", () => {
  it.each([
    [23.12, 23.9],
    [23.9, 23.9],
    [23.95, 24.9],
    [0.5, 0.9],
  ])("%s → %s", (input, expected) => expect(roundToNinety(input)).toBe(expected));
});
