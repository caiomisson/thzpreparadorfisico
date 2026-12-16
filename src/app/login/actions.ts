"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type EstadoLogin = { etapa: "email" | "senha"; email?: string; erro?: string };

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Aluno: entra só com o e-mail que o treinador cadastrou (sem senha, sem e-mail de confirmação).
 * Treinador: o mesmo campo pede, em seguida, a senha.
 */
export async function entrar(estado: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_OK.test(email)) return { etapa: "email", email, erro: "Digite um e-mail válido." };

  const admin = createAdminClient();
  const { data: perfil } = await admin.from("profiles").select("role").eq("email", email).maybeSingle();
  const { data: ehAdmin } = await admin.from("admin_emails").select("email").eq("email", email).maybeSingle();

  // Treinador: exige senha
  if (perfil?.role === "admin" || ehAdmin) {
    const senha = String(form.get("senha") ?? "");
    if (estado.etapa !== "senha" || !senha) return { etapa: "senha", email };
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) return { etapa: "senha", email, erro: "Senha incorreta." };
    redirect("/admin");
  }

  if (!perfil) {
    return { etapa: "email", email, erro: "Este e-mail ainda não foi cadastrado. Fale com o seu treinador." };
  }

  // Aluno cadastrado: gera a sessão no servidor, sem enviar e-mail
  const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const hash = link?.properties?.hashed_token;
  if (error || !hash) return { etapa: "email", email, erro: "Não foi possível entrar agora. Tente de novo." };
  const supabase = await createClient();
  const { error: e2 } = await supabase.auth.verifyOtp({ token_hash: hash, type: "magiclink" });
  if (e2) return { etapa: "email", email, erro: "Não foi possível entrar agora. Tente de novo." };
  redirect("/inicio");
}
