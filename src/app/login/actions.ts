"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type EstadoLogin = { etapa: "email" | "codigo"; email?: string; erro?: string; aviso?: string };

async function emailEhAdmin(email: string) {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("admin_emails").select("email").eq("email", email).maybeSingle();
    return !!data;
  } catch {
    return false;
  }
}

export async function enviarCodigo(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { etapa: "email", erro: "Digite um e-mail válido." };

  const h = await headers();
  const origem = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Alunos só entram se o treinador já criou o cadastro.
      shouldCreateUser: await emailEhAdmin(email),
      emailRedirectTo: `${origem}/auth/confirm`,
    },
  });
  if (error) {
    const naoCadastrado = /signups? not allowed|not found|otp_disabled/i.test(error.message);
    return {
      etapa: "email",
      email,
      erro: naoCadastrado
        ? "Este e-mail ainda não tem cadastro. Fale com o seu treinador."
        : "Não foi possível enviar o código agora. Tente de novo em instantes.",
    };
  }
  return { etapa: "codigo", email, aviso: `Enviamos um código e um link para ${email}.` };
}

export async function confirmarCodigo(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "");
  const token = String(form.get("codigo") ?? "").replace(/\D/g, "");
  if (token.length < 6) return { etapa: "codigo", email, erro: "Digite o código recebido por e-mail." };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { etapa: "codigo", email, erro: "Código inválido ou expirado. Peça um novo." };
  redirect("/");
}
