import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Perfil = {
  id: string;
  role: "admin" | "aluno";
  nome: string;
  email: string;
  data_nascimento: string | null;
  altura_cm: number | null;
  modalidades: string[];
  lesoes_restricoes: string | null;
  graficos: string[];
  tema: "claro" | "escuro";
  calendario_token: string;
};

export async function getSessao() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, perfil: null as Perfil | null };
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  return { supabase, user: data.user, perfil: (perfil as Perfil) ?? null };
}

export async function requireAluno() {
  const s = await getSessao();
  if (!s.user || !s.perfil) redirect("/login");
  if (s.perfil.role === "admin") redirect("/admin");
  return s as typeof s & { perfil: Perfil };
}

export async function requireAdmin() {
  const s = await getSessao();
  if (!s.user || !s.perfil) redirect("/login");
  if (s.perfil.role !== "admin") redirect("/inicio");
  return s as typeof s & { perfil: Perfil };
}

export function idade(nascimento: string | null) {
  if (!nascimento) return null;
  const n = new Date(nascimento + "T00:00:00");
  const hoje = new Date();
  let i = hoje.getFullYear() - n.getFullYear();
  const m = hoje.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < n.getDate())) i--;
  return i;
}
