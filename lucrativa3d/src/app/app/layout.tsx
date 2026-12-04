import Link from "next/link";
import { logout } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print border-b border-slate-200 bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:flex-col lg:border-b-0 lg:border-r">
        <Link href="/app" className="mb-4 block lg:mb-6"><Logo /></Link>
        <Nav />
        <div className="mt-4 hidden border-t border-slate-100 pt-4 text-sm lg:mt-auto lg:block">
          <p className="truncate font-medium">{user.businessName || user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <p className="mt-1 text-xs">
            Plano <span className="font-medium text-brand-700">{PLAN_LIMITS[user.plan].label}</span>
          </p>
          <form action={logout} className="mt-3">
            <button className="text-xs text-slate-500 hover:text-slate-900">Sair</button>
          </form>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
