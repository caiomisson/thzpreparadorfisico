"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

const MODS = ["musculacao", "corrida", "mobilidade"];

export async function salvarExercicio(f: FormData) {
  const { supabase } = await requireAdmin();
  const s = (k: string) => String(f.get(k) ?? "").trim() || null;
  const modalidade = s("modalidade");
  if (!s("nome") || !modalidade || !MODS.includes(modalidade)) return;
  const dados = { nome: s("nome"), modalidade, grupo_muscular: s("grupo_muscular"), descricao: s("descricao"), video_url: s("video_url") };
  const id = s("id");
  if (id) await supabase.from("exercicios").update(dados).eq("id", id);
  else await supabase.from("exercicios").insert(dados);
  revalidatePath("/admin/exercicios");
}

export async function excluirExercicio(f: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("exercicios").delete().eq("id", String(f.get("id")));
  revalidatePath("/admin/exercicios");
}
