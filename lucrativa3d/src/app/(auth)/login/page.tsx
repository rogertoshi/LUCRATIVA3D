"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

export default function LoginPage() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-semibold">Entrar</h1>
      <Field label="E-mail" name="email" type="email" required autoComplete="email" />
      <Field label="Senha" name="password" type="password" required autoComplete="current-password" />
      <FormMessage state={state} />
      <SubmitButton className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        Entrar
      </SubmitButton>
      <p className="text-center text-sm text-slate-500">
        Não tem conta? <Link href="/cadastro" className="font-medium text-brand-700">Criar grátis</Link>
      </p>
    </form>
  );
}
