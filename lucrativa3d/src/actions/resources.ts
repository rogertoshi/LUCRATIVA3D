"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLAN_LIMITS } from "@/lib/plans";
import type { FormState } from "./auth";

// Campos numéricos chegam como texto; aceita "1,95" e "1.234,50".
function toNumber(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const s = v.trim();
  if (!s) return NaN;
  return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
}
const n = (min = 0) =>
  z.preprocess(toNumber, z.number({ message: "Número inválido" }).min(min, `Valor mínimo: ${min}`));
const text = z.string().trim();
const optional = z.string().trim().optional().transform((v) => v || null);

const fields = (fd: FormData) => Object.fromEntries(fd);
const fail = (e: z.ZodError): FormState => ({ error: e.issues[0].message });

// ---------- Impressoras ----------
const printerSchema = z.object({
  name: text.min(1, "Informe o nome"),
  powerWatts: n(1),
  purchasePrice: n(),
  lifespanHours: n(1),
  maintenancePerHour: n(),
});

export async function savePrinter(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = printerSchema.safeParse(fields(fd));
  if (!parsed.success) return fail(parsed.error);
  const id = fd.get("id")?.toString();
  if (id) {
    await db.printer.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  } else {
    const count = await db.printer.count({ where: { userId: user.id, archived: false } });
    if (count >= PLAN_LIMITS[user.plan].printers) {
      return { error: `O plano ${PLAN_LIMITS[user.plan].label} permite ${PLAN_LIMITS[user.plan].printers} impressora(s). Faça upgrade para o Pro.` };
    }
    await db.printer.create({ data: { ...parsed.data, userId: user.id } });
  }
  revalidatePath("/app/impressoras");
  return { ok: "Impressora salva" };
}

export async function archivePrinter(id: string) {
  const user = await requireUser();
  await db.printer.updateMany({ where: { id, userId: user.id }, data: { archived: true } });
  revalidatePath("/app/impressoras");
}

// ---------- Filamentos ----------
const filamentSchema = z.object({
  name: text.min(1, "Informe o nome"),
  material: text.min(1),
  brand: optional,
  color: optional,
  spoolPrice: n(),
  spoolWeightG: n(1),
});

export async function saveFilament(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = filamentSchema.safeParse(fields(fd));
  if (!parsed.success) return fail(parsed.error);
  const id = fd.get("id")?.toString();
  if (id) await db.filament.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  else await db.filament.create({ data: { ...parsed.data, userId: user.id } });
  revalidatePath("/app/filamentos");
  return { ok: "Filamento salvo" };
}

export async function archiveFilament(id: string) {
  const user = await requireUser();
  await db.filament.updateMany({ where: { id, userId: user.id }, data: { archived: true } });
  revalidatePath("/app/filamentos");
}

// ---------- Canais de venda ----------
const channelSchema = z.object({
  name: text.min(1, "Informe o nome"),
  feePct: n().pipe(z.number().max(99, "Taxa deve ser menor que 99%")),
  fixedFee: n(),
});

export async function saveChannel(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = channelSchema.safeParse(fields(fd));
  if (!parsed.success) return fail(parsed.error);
  const id = fd.get("id")?.toString();
  if (id) await db.salesChannel.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  else {
    const sortOrder = await db.salesChannel.count({ where: { userId: user.id } });
    await db.salesChannel.create({ data: { ...parsed.data, sortOrder, userId: user.id } });
  }
  revalidatePath("/app/canais");
  return { ok: "Canal salvo" };
}

export async function deleteChannel(id: string) {
  const user = await requireUser();
  await db.salesChannel.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/app/canais");
}

// ---------- Configurações ----------
const settingsSchema = z.object({
  businessName: optional,
  phone: optional,
  energyCostKwh: n(),
  laborHourRate: n(),
  failureRatePct: n().pipe(z.number().max(90)),
  wastePct: n().pipe(z.number().max(100)),
  defaultMarkupPct: n(),
  taxPct: n().pipe(z.number().max(90)),
  quoteValidDays: n(1).pipe(z.number().int("Use dias inteiros")),
  quoteNotes: optional,
});

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(fields(fd));
  if (!parsed.success) return fail(parsed.error);
  const { businessName, phone, ...settings } = parsed.data;
  const data = { ...settings, roundPrice: fd.get("roundPrice") === "on" };
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { businessName, phone } }),
    db.settings.upsert({ where: { userId: user.id }, update: data, create: { ...data, userId: user.id } }),
  ]);
  revalidatePath("/app", "layout");
  return { ok: "Configurações salvas" };
}
