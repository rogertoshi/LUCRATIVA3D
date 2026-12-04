"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import type { FormState } from "@/actions/auth";
import { btn, Field, FormMessage, inputCls, SubmitButton } from "./ui";

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "number";
  suffix?: string;
  hint?: string;
  required?: boolean;
  options?: string[];
  wide?: boolean;
}

/**
 * Formulário de cadastro/edição reutilizado em impressoras, filamentos e canais.
 * Sem `values.id` → cria; com id → edita.
 */
export function EntityForm({
  title,
  subtitle,
  fields,
  values,
  action,
  remove,
  removeLabel = "Excluir",
  startOpen = false,
}: {
  title: string;
  subtitle?: string;
  fields: FieldDef[];
  values?: Record<string, unknown>;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  remove?: () => Promise<void>;
  removeLabel?: string;
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [state, formAction] = useActionState(action, undefined);
  const [removing, startRemove] = useTransition();
  const isNew = !values?.id;
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    if (state?.ok && isNew) {
      setFormKey((k) => k + 1); // limpa o formulário de criação
      setOpen(false);
    }
  }, [state, isNew]);

  if (!open) {
    return isNew ? (
      <button type="button" className={btn.primary} onClick={() => setOpen(true)}>+ {title}</button>
    ) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-brand-500"
      >
        <span>
          <span className="block font-medium">{title}</span>
          {subtitle && <span className="block text-sm text-slate-500">{subtitle}</span>}
        </span>
        <span className="text-sm text-brand-700">Editar</span>
      </button>
    );
  }

  return (
    <form key={formKey} action={formAction} className="rounded-xl border border-brand-500/40 bg-white p-5 shadow-sm">
      <h3 className="mb-4 font-semibold">{isNew ? title : `Editar: ${title}`}</h3>
      {!isNew && <input type="hidden" name="id" value={String(values?.id)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) =>
          f.options ? (
            <label key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
              <span className="mb-1 block text-sm font-medium text-slate-700">{f.label}</span>
              <select name={f.name} defaultValue={String(values?.[f.name] ?? f.options[0])} className={inputCls}>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          ) : (
            <Field
              key={f.name}
              className={f.wide ? "sm:col-span-2" : ""}
              label={f.label}
              name={f.name}
              suffix={f.suffix}
              hint={f.hint}
              required={f.required}
              inputMode={f.type === "number" ? "decimal" : undefined}
              defaultValue={values?.[f.name] == null ? "" : String(values[f.name])}
            />
          ),
        )}
      </div>
      <div className="mt-4"><FormMessage state={state} /></div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SubmitButton>Salvar</SubmitButton>
        <button type="button" className={btn.ghost} onClick={() => setOpen(false)}>Fechar</button>
        {remove && (
          <button
            type="button"
            disabled={removing}
            className={`${btn.danger} ml-auto`}
            onClick={() => confirm(`${removeLabel}?`) && startRemove(() => remove())}
          >
            {removeLabel}
          </button>
        )}
      </div>
    </form>
  );
}
