import "server-only";
import { cache } from "react";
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

/** Usuário logado + perfil. Uma consulta por requisição (cache), mesmo com layout e página chamando. */
export const getSessao = cache(async () => {
  const supabase = await createClient();
  // getClaims valida o token sem ir ao servidor de Auth quando as chaves são assimétricas
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return { supabase, user: null, perfil: null as Perfil | null };
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", id).single();
  return { supabase, user: { id, email: (data.claims.email as string | undefined) ?? null }, perfil: (perfil as Perfil) ?? null };
});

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
