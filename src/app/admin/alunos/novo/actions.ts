"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type EstadoNovo = { erro?: string };
const MODS = ["musculacao", "corrida", "mobilidade"];
const GRAFS = ["consistencia", "peso", "atividade", "forca_carga_total", "forca_prs", "corrida_km", "corrida_pace", "corrida_prs"];

export async function criarAluno(_: EstadoNovo, f: FormData): Promise<EstadoNovo> {
  await requireAdmin();
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const num = (k: string) => { const v = Number(s(k).replace(",", ".")); return Number.isFinite(v) && s(k) !== "" ? v : null; };
  const email = s("email").toLowerCase();
  const nome = s("nome");
  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Preencha nome e um e-mail válido." };
  const modalidades = f.getAll("modalidades").map(String).filter((m) => MODS.includes(m));
  if (modalidades.length === 0) return { erro: "Escolha ao menos uma modalidade." };
  const graficos = f.getAll("graficos").map(String).filter((g) => GRAFS.includes(g));
  const valor = num("valor") ?? 0;
  if (valor < 0) return { erro: "O valor do plano não pode ser negativo." };

  const admin = createAdminClient();
  const { data: criado, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { nome } });
  if (error || !criado.user) {
    return { erro: /already|registered|exists/i.test(error?.message ?? "") ? "Já existe um cadastro com este e-mail." : "Não foi possível criar o aluno." };
  }
  const id = criado.user.id;
  const altura = num("altura");
  const { error: e2 } = await admin.from("profiles").update({
    nome, data_nascimento: s("nascimento") || null,
    altura_cm: altura ? (altura < 3 ? altura * 100 : altura) : null,   // aceita 1,68 ou 168
    modalidades, graficos, lesoes_restricoes: s("lesoes") || null,
  }).eq("id", id);
  if (e2) return { erro: "Aluno criado, mas houve erro ao salvar os dados. Edite o cadastro." };

  const peso = num("peso");
  if (peso) await admin.from("peso_historico").insert({ aluno_id: id, peso_kg: peso });
  await admin.from("assinaturas").insert({
    aluno_id: id, plano_nome: s("plano") || (valor === 0 ? "Gratuito" : "Plano"), valor,
    vencimento: s("vencimento") || null,
  });
  redirect("/admin");
}
