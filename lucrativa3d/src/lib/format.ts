const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dec = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export const money = (n: number) => brl.format(Number.isFinite(n) ? n : 0);
export const decimal = (n: number) => dec.format(Number.isFinite(n) ? n : 0);

export function hoursLabel(h: number) {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return hh ? `${hh}h ${String(mm).padStart(2, "0")}min` : `${mm}min`;
}

export const dateBR = (d: Date | string) => new Date(d).toLocaleDateString("pt-BR");

export const STATUS_LABEL = {
  DRAFT: "Rascunho",
  SENT: "Enviado",
  APPROVED: "Aprovado",
  REJECTED: "Recusado",
} as const;
