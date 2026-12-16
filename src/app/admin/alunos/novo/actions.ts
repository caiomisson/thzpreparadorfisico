"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { lerAluno } from "@/lib/aluno-form";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EstadoAluno } from "@/components/admin/aluno-form";

export async function criarAluno(_: EstadoAluno, f: FormData): Promise<EstadoAluno> {
  await requireAdmin();
  const r = lerAluno(f);
  if ("erro" in r) return { erro: r.erro };
  const { dados, peso, plano } = r;

  const admin = createAdminClient();
  const { data: criado, error } = await admin.auth.admin.createUser({
    email: dados.email, email_confirm: true, user_metadata: { nome: dados.nome },
  });
  if (error || !criado.user) {
    return { erro: /already|registered|exists/i.test(error?.message ?? "") ? "Já existe um cadastro com este e-mail." : "Não foi possível criar o aluno." };
  }
  const id = criado.user.id;
  const { email, ...resto } = dados;
  void email;
  const { error: e2 } = await admin.from("profiles").update(resto).eq("id", id);
  if (e2) return { erro: "Aluno criado, mas houve erro ao salvar os dados. Abra o cadastro para corrigir." };
  if (peso) await admin.from("peso_historico").insert({ aluno_id: id, peso_kg: peso });
  await admin.from("assinaturas").insert({ aluno_id: id, ...plano });
  redirect("/admin");
}
