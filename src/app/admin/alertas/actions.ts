"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function marcarLido(form: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("alertas").update({ lido: true }).eq("id", String(form.get("id")));
  revalidatePath("/admin", "layout");
}
