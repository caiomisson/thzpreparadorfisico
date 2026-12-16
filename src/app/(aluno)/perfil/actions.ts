"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAluno } from "@/lib/auth";

async function usuario() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, id: data.user?.id };
}

export async function definirTema(tema: "claro" | "escuro") {
  const { supabase, id } = await usuario();
  (await cookies()).set("thz-tema", tema, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  if (id) await supabase.from("profiles").update({ tema }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function registrarPeso(form: FormData) {
  const peso = Number(String(form.get("peso")).replace(",", "."));
  if (!(peso >= 20 && peso <= 400)) return;
  const { supabase, id } = await usuario();
  if (!id) return;
  await supabase.from("peso_historico").insert({ aluno_id: id, peso_kg: peso });
  revalidatePath("/perfil");
}

export async function salvarMeta(form: FormData) {
  const titulo = String(form.get("titulo") ?? "").trim();
  const data = String(form.get("data") ?? "");
  const tipo = form.get("tipo") === "meta" ? "meta" : "competicao";
  if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return;
  const { supabase, id } = await usuario();
  if (!id) return;
  await supabase.from("metas").update({ ativa: false }).eq("aluno_id", id).eq("ativa", true);
  await supabase.from("metas").insert({ aluno_id: id, titulo, data, tipo });
  revalidatePath("/perfil");
  revalidatePath("/inicio");
}

/** Troca o link secreto do calendário (o antigo deixa de funcionar). */
export async function novoLinkCalendario() {
  const { perfil } = await requireAluno();
  await createAdminClient().from("profiles").update({ calendario_token: crypto.randomUUID() }).eq("id", perfil.id);
  revalidatePath("/perfil");
}
