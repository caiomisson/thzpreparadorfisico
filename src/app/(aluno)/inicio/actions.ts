"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hoje } from "@/lib/datas";

export async function salvarCheckin(form: FormData) {
  const n = (k: string) => Number(form.get(k));
  const [sono, energia, fadiga] = [n("sono"), n("energia"), n("fadiga")];
  if (![sono, energia, fadiga].every((v) => v >= 1 && v <= 5)) return;
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  await supabase.from("checkins").insert({ aluno_id: u.user.id, data: hoje(), sono, energia, fadiga });
  revalidatePath("/inicio");
}
