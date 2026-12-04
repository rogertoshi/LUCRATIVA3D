"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

export default function SignupPage() {
  const [state, action] = useActionState(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-semibold">Criar conta grátis</h1>
      <Field label="Seu nome" name="name" required autoComplete="name" />
      <Field label="Nome do negócio (opcional)" name="businessName" placeholder="Ex.: Ateliê 3D da Ana" />
      <Field label="E-mail" name="email" type="email" required autoComplete="email" />
      <Field label="Senha" name="password" type="password" required minLength={8} autoComplete="new-password" hint="Mínimo de 8 caracteres" />
      <FormMessage state={state} />
      <SubmitButton className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        Criar conta
      </SubmitButton>
      <p className="text-center text-sm text-slate-500">
        Já tem conta? <Link href="/login" className="font-medium text-brand-700">Entrar</Link>
      </p>
    </form>
  );
}
