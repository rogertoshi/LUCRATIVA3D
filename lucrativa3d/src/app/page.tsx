import Link from "next/link";
import { Logo } from "@/components/logo";
import { PLAN_LIMITS } from "@/lib/plans";
import { money } from "@/lib/format";

const features = [
  ["Custo real, centavo por centavo", "Filamento, energia, desgaste da impressora, manutenção, mão de obra, embalagem e taxa de falha."],
  ["Lê o arquivo do fatiador", "Arraste o G-code do Bambu Studio, OrcaSlicer, PrusaSlicer ou Cura e o tempo e o peso são preenchidos sozinhos."],
  ["Preço por canal de venda", "Veja na hora quanto cobrar na venda direta, na feira, no Mercado Livre e na Shopee para manter o mesmo lucro."],
  ["Orçamento pronto para o cliente", "Gere um orçamento bonito para enviar por WhatsApp ou imprimir em PDF, e acompanhe o que foi aprovado."],
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo className="text-lg" />
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="text-slate-600 hover:text-slate-900">Entrar</Link>
          <Link href="/cadastro" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">
            Criar conta grátis
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:py-24">
        <p className="mb-4 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
          Para makers que vendem impressão 3D
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Pare de chutar preço.<br />Saiba quanto cobrar por cada peça.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          A Lucrativa 3D calcula o custo real da sua impressão em filamento e sugere o preço de venda já considerando as
          taxas do marketplace e os impostos.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/cadastro" className="rounded-lg bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700">
            Começar grátis
          </Link>
          <Link href="/login" className="rounded-lg border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-50">
            Já tenho conta
          </Link>
        </div>
      </section>

      <section className="border-y border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(([title, text]) => (
            <div key={title}>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">Planos</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold">{PLAN_LIMITS.FREE.label}</h3>
            <p className="mt-2 text-3xl font-bold">R$ 0</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>✓ Calculadora completa ilimitada</li>
              <li>✓ {PLAN_LIMITS.FREE.quotesPerMonth} orçamentos salvos por mês</li>
              <li>✓ {PLAN_LIMITS.FREE.printers} impressora</li>
              <li>✓ Leitura de G-code</li>
            </ul>
          </div>
          <div className="rounded-xl border-2 border-brand-500 p-6">
            <h3 className="font-semibold">{PLAN_LIMITS.PRO.label}</h3>
            <p className="mt-2 text-3xl font-bold">
              {money(PLAN_LIMITS.PRO.priceMonthly)}<span className="text-base font-normal text-slate-500">/mês</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>✓ Orçamentos ilimitados</li>
              <li>✓ Impressoras ilimitadas</li>
              <li>✓ Tudo do plano Grátis</li>
              <li>✓ Relatórios de vendas (em breve)</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="py-10 text-center text-xs text-slate-400">© {new Date().getFullYear()} Lucrativa 3D</footer>
    </div>
  );
}
