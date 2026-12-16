"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { lerAluno } from "@/lib/aluno-form";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EstadoAluno } from "@/components/admin/aluno-form";

export async function salvarAluno(id: string, _: EstadoAluno, f: FormData): Promise<EstadoAluno> {
  await requireAdmin();
  const r = lerAluno(f);
  if ("erro" in r) return { erro: r.erro };
  const { dados, peso, plano } = r;
  const admin = createAdminClient();

  const { data: atual } = await admin.from("profiles").select("email,role").eq("id", id).single();
  if (!atual || atual.role !== "aluno") return { erro: "Aluno não encontrado." };

  // Troca de e-mail = troca do login do aluno
  if (atual.email !== dados.email) {
    const { error } = await admin.auth.admin.updateUserById(id, { email: dados.email, email_confirm: true });
    if (error) return { erro: /already|registered|exists/i.test(error.message) ? "Já existe outro cadastro com este e-mail." : "Não foi possível trocar o e-mail." };
  }
  const { error: e2 } = await admin.from("profiles").update(dados).eq("id", id);
  if (e2) return { erro: "Não foi possível salvar os dados." };

  if (peso) {
    const { data: ult } = await admin.from("peso_historico").select("peso_kg").eq("aluno_id", id)
      .order("registrado_em", { ascending: false }).limit(1).maybeSingle();
    if (!ult || Number(ult.peso_kg) !== peso) await admin.from("peso_historico").insert({ aluno_id: id, peso_kg: peso });
  }

  // Corrige o plano atual (renovação nova é feita em Planos)
  const { data: sub } = await admin.from("assinaturas").select("id").eq("aluno_id", id)
    .order("inicio", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (sub) await admin.from("assinaturas").update(plano).eq("id", sub.id);
  else await admin.from("assinaturas").insert({ aluno_id: id, ...plano });

  revalidatePath("/admin", "layout");
  return { ok: "Alterações salvas." };
}

export async function excluirAluno(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("role").eq("id", id).single();
  if (p?.role !== "aluno") return;
  // Apaga o login e, em cascata, todos os dados do aluno
  await admin.auth.admin.deleteUser(id);
  revalidatePath("/admin", "layout");
  redirect("/admin");
}
