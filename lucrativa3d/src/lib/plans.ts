import type { Plan } from "@prisma/client";

export const PLAN_LIMITS: Record<Plan, { label: string; quotesPerMonth: number; printers: number; priceMonthly: number }> = {
  FREE: { label: "Grátis", quotesPerMonth: 15, printers: 1, priceMonthly: 0 },
  PRO: { label: "Pro", quotesPerMonth: Infinity, printers: Infinity, priceMonthly: 29.9 },
};
