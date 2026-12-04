"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

const items = [
  { href: "/app", label: "Início" },
  { href: "/app/calcular", label: "Nova precificação" },
  { href: "/app/orcamentos", label: "Orçamentos" },
  { href: "/app/impressoras", label: "Impressoras" },
  { href: "/app/filamentos", label: "Filamentos" },
  { href: "/app/canais", label: "Canais de venda" },
  { href: "/app/configuracoes", label: "Configurações" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((i) => {
        const active = i.href === "/app" ? path === "/app" : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cx(
              "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium",
              active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100",
            )}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
