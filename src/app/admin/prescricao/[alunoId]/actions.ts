"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

const caminho = (id: string) => `/admin/prescricao/${id}`;
const num = (f: FormData, k: string) => { const s = String(f.get(k) ?? "").replace(",", ".").trim(); return s === "" ? null : Number(s); };
const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

export async function salvarPerfilCorrida(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  const escala = f.get("escala") === "borg20" ? "borg20" : "pse10";
  await supabase.from("profiles").update({ escala_esforco: escala, fc_repouso: num(f, "fc_repouso"), fc_pico: num(f, "fc_pico") }).eq("id", alunoId);
  revalidatePath(caminho(alunoId));
}

export async function adicionarTeste(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  const tempo = String(f.get("tempo") ?? "").trim(); // "13:40" ou "820"
  const seg = tempo.includes(":") ? tempo.split(":").map(Number).reduce((a, b) => a * 60 + b, 0) : Number(tempo);
  const dist = num(f, "distancia_km");
  if (!txt(f, "data") || !dist || !seg) return;
  await supabase.from("testes_corrida").insert({
    aluno_id: alunoId, data: txt(f, "data"), distancia_m: Math.round(dist * 1000), tempo_seg: seg,
    fc_pico: num(f, "fc_pico_teste"), condicoes: txt(f, "condicoes"),
  });
  revalidatePath(caminho(alunoId));
}

export async function removerTeste(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("testes_corrida").delete().eq("id", String(f.get("id")));
  revalidatePath(caminho(alunoId));
}

export async function criarCiclo(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  if (!txt(f, "titulo") || !txt(f, "inicio")) return;
  await supabase.from("ciclos").insert({
    aluno_id: alunoId, titulo: txt(f, "titulo"), inicio: txt(f, "inicio"), prova_data: txt(f, "prova_data"),
    prova_distancia_km: num(f, "prova_km"), metodo_referencia: txt(f, "metodo"), orientacoes: txt(f, "orientacoes"),
  });
  revalidatePath(caminho(alunoId));
}

export async function criarBloco(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  const semanas = Number(f.get("semanas"));
  if (!txt(f, "inicio") || !(semanas >= 1 && semanas <= 4)) return;
  await supabase.from("blocos").insert({
    aluno_id: alunoId, ciclo_id: txt(f, "ciclo_id"), fase: txt(f, "fase"), titulo: txt(f, "fase"),
    inicio: txt(f, "inicio"), semanas, publicado: false,
  });
  revalidatePath(caminho(alunoId));
}

export async function alternarPublicacao(alunoId: string, f: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("blocos").update({ publicado: f.get("publicar") === "1" }).eq("id", String(f.get("id")));
  revalidatePath(caminho(alunoId));
}
