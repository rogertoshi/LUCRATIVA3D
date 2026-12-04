"use server";

import type { QuoteStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { loadCatalog } from "@/lib/catalog";
import { db } from "@/lib/db";
import { PLAN_LIMITS } from "@/lib/plans";
import { calculatePrice } from "@/lib/pricing";
import { buildPricingInput, quoteFormSchema } from "@/lib/quote-input";

export type SaveQuoteResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveQuote(raw: unknown): Promise<SaveQuoteResult> {
  const user = await requireUser();
  const parsed = quoteFormSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const form = parsed.data;

  const limit = PLAN_LIMITS[user.plan].quotesPerMonth;
  if (Number.isFinite(limit)) {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const used = await db.quote.count({ where: { userId: user.id, createdAt: { gte: monthStart } } });
    if (used >= limit) {
      return { ok: false, error: `Você atingiu o limite de ${limit} orçamentos/mês do plano Grátis. Faça upgrade para o Pro.` };
    }
  }

  // Recalcula no servidor com os dados do banco: nunca confia no valor vindo do navegador.
  const catalog = await loadCatalog(user.id);
  const pricing = buildPricingInput(form, catalog);
  if (!pricing) return { ok: false, error: "Impressora, filamento ou canal não encontrado" };
  const result = calculatePrice(pricing);
  if (result.invalid) return { ok: false, error: "Taxas + impostos somam 100% ou mais: preço impossível" };

  // Número sequencial por usuário; repete em caso de corrida (unique userId+number).
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await db.quote.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" }, select: { number: true } });
    try {
      const quote = await db.quote.create({
        data: {
          userId: user.id,
          number: (last?.number ?? 0) + 1,
          title: form.title,
          clientName: form.clientName || null,
          clientPhone: form.clientPhone || null,
          notes: form.notes || null,
          printerId: form.printerId,
          channelId: form.channelId,
          quantity: form.quantity,
          inputs: { form, pricing } as object,
          result: result as object,
          unitCost: result.unitCost,
          unitPrice: result.unitPrice,
          totalPrice: result.totalPrice,
        },
      });
      revalidatePath("/app", "layout");
      return { ok: true, id: quote.id };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  return { ok: false, error: "Não foi possível salvar" };
}

const STATUSES: QuoteStatus[] = ["DRAFT", "SENT", "APPROVED", "REJECTED"];

export async function setQuoteStatus(id: string, status: QuoteStatus) {
  const user = await requireUser();
  if (!STATUSES.includes(status)) return;
  await db.quote.updateMany({ where: { id, userId: user.id }, data: { status } });
  revalidatePath("/app", "layout");
}

export async function deleteQuote(id: string) {
  const user = await requireUser();
  await db.quote.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/app", "layout");
}
