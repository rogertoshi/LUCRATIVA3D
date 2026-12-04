import type { QuoteStatus } from "@prisma/client";
import { STATUS_LABEL } from "@/lib/format";

const colors: Record<QuoteStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-sky-100 text-sky-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: QuoteStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[status]}`}>{STATUS_LABEL[status]}</span>;
}
