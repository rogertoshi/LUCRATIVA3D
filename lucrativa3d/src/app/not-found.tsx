import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <p className="mt-2 text-slate-600">Página não encontrada.</p>
      <Link href="/app" className="mt-4 text-sm font-medium text-brand-700 hover:underline">Voltar ao início</Link>
    </div>
  );
}
