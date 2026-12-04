"use client";

import type { QuoteStatus } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteQuote, setQuoteStatus } from "@/actions/quotes";
import { STATUS_LABEL } from "@/lib/format";
import { btn } from "./ui";

export function QuoteActions({ id, status, whatsappText, clientPhone }: { id: string; status: QuoteStatus; whatsappText: string; clientPhone?: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const digits = clientPhone?.replace(/\D/g, "") ?? "";
  const phone = digits && digits.length <= 11 ? `55${digits}` : digits;
  const wa = `https://wa.me/${phone}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <select
        aria-label="Status"
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-brand-500"
        value={status}
        disabled={pending}
        onChange={(e) => start(() => setQuoteStatus(id, e.target.value as QuoteStatus))}
      >
        {(Object.keys(STATUS_LABEL) as QuoteStatus[]).map((s) => (
          <option key={s} value={s}>{STATUS_LABEL[s]}</option>
        ))}
      </select>
      <a href={wa} target="_blank" rel="noopener noreferrer" className={btn.secondary}>Enviar no WhatsApp</a>
      <button type="button" className={btn.secondary} onClick={() => window.print()}>Imprimir / PDF</button>
      <Link href={`/app/calcular?de=${id}`} className={btn.secondary}>Duplicar</Link>
      <button
        type="button"
        className={btn.danger}
        disabled={pending}
        onClick={() => {
          if (!confirm("Excluir este orçamento?")) return;
          start(async () => {
            await deleteQuote(id);
            router.push("/app/orcamentos");
          });
        }}
      >
        Excluir
      </button>
    </div>
  );
}
