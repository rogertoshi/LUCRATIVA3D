import "server-only";
import { db } from "./db";
import type { Catalog } from "./quote-input";

export async function loadCatalog(userId: string): Promise<Catalog> {
  const [printers, filaments, channels, settings] = await Promise.all([
    db.printer.findMany({ where: { userId, archived: false }, orderBy: { createdAt: "asc" } }),
    db.filament.findMany({ where: { userId, archived: false }, orderBy: { createdAt: "asc" } }),
    db.salesChannel.findMany({ where: { userId }, orderBy: { sortOrder: "asc" } }),
    db.settings.upsert({ where: { userId }, update: {}, create: { userId } }),
  ]);
  return {
    printers: printers.map(({ id, name, powerWatts, purchasePrice, lifespanHours, maintenancePerHour }) => ({
      id, name, powerWatts, purchasePrice, lifespanHours, maintenancePerHour,
    })),
    filaments: filaments.map(({ id, name, material, color, spoolPrice, spoolWeightG }) => ({
      id, name, material, color, spoolPrice, spoolWeightG,
    })),
    channels: channels.map(({ id, name, feePct, fixedFee }) => ({ id, name, feePct, fixedFee })),
    settings: {
      energyCostKwh: settings.energyCostKwh,
      laborHourRate: settings.laborHourRate,
      failureRatePct: settings.failureRatePct,
      wastePct: settings.wastePct,
      defaultMarkupPct: settings.defaultMarkupPct,
      taxPct: settings.taxPct,
      roundPrice: settings.roundPrice,
    },
  };
}
