"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

// O sistema só avisa; o bloqueio é sempre uma decisão manual do treinador.
export async function alternarBloqueio(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(form.get("assinatura_id"));
  const bloquear = form.get("bloquear") === "1";
  await supabase.from("assinaturas")
    .update({ bloqueada: bloquear, bloqueada_em: bloquear ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath("/admin", "layout");
}
