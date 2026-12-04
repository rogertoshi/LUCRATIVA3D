"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { DEFAULT_CHANNELS, DEFAULT_FILAMENTS, DEFAULT_PRINTER } from "@/lib/defaults";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

export type FormState = { error?: string; ok?: string } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome"),
  businessName: z.string().trim().optional(),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres"),
});

async function startSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await signSession(userId), sessionCookieOptions);
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, businessName, email, password } = parsed.data;

  if (await db.user.findUnique({ where: { email } })) return { error: "Já existe uma conta com esse e-mail" };

  const user = await db.user.create({
    data: {
      name,
      businessName: businessName || null,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      settings: { create: {} },
      channels: { create: DEFAULT_CHANNELS },
      printers: { create: DEFAULT_PRINTER },
      filaments: { create: DEFAULT_FILAMENTS },
    },
  });
  await startSession(user.id);
  redirect("/app?bemvindo=1");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "E-mail ou senha incorretos" };
  }
  await startSession(user.id);
  redirect("/app");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
