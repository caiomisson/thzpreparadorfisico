"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EstadoRegistro = { ok?: boolean; erro?: string };

export async function registrarTreino(treinoId: string, _: EstadoRegistro, f: FormData): Promise<EstadoRegistro> {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { erro: "Sessão expirada. Entre de novo." };
  const { data: p } = await supabase.from("profiles").select("escala_esforco").eq("id", u.user.id).single();
  const n = (k: string) => { const s = String(f.get(k) ?? "").replace(",", ".").trim(); if (!s) return null; const v = Number(s); return Number.isFinite(v) ? v : null; };
  const minutos = (() => { // aceita "52" ou "52:30"
    const s = String(f.get("min_reais") ?? "").trim();
    if (s.includes(":")) { const [m, sec] = s.split(":").map(Number); return m + (sec || 0) / 60; }
    return n("min_reais");
  })();
  const esforco = n("esforco");
  const { error } = await supabase.from("execucoes").upsert({
    treino_id: treinoId, aluno_id: u.user.id, concluido_em: new Date().toISOString(), progresso: 100,
    km_real: n("km_real"), min_reais: minutos == null ? null : Math.round(minutos * 10) / 10,
    fc_media: n("fc_media"), fc_pico: n("fc_pico"),
    esforco, escala: esforco == null ? null : p?.escala_esforco ?? "pse10",
    pse: esforco != null && p?.escala_esforco !== "borg20" ? esforco : null,
    recuperacao: n("recuperacao"), comentario: String(f.get("comentario") ?? "").trim() || null,
  }, { onConflict: "treino_id" });
  if (error) return { erro: "Não foi possível salvar. Confira os valores." };
  if (n("km_real")) {
    const { data: t } = await supabase.from("treinos").select("data").eq("id", treinoId).single();
    const { data: ex } = await supabase.from("execucoes").select("id").eq("treino_id", treinoId).single();
    if (t && ex && minutos) {
      await supabase.from("atividades_corrida").delete().eq("execucao_id", ex.id);
      await supabase.from("atividades_corrida").insert({
        aluno_id: u.user.id, execucao_id: ex.id, data: t.data, distancia_km: n("km_real"), duracao_seg: Math.round(minutos * 60), origem: "treino",
      });
    }
  }
  revalidatePath(`/treinos/${treinoId}`); revalidatePath("/inicio"); revalidatePath("/treinos");
  return { ok: true };
}

/** Garante a execução (em andamento) do treino e devolve o id. */
async function execucaoDe(treinoId: string) {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { supabase, id: null as string | null };
  const { data: ex } = await supabase.from("execucoes").select("id").eq("treino_id", treinoId).maybeSingle();
  if (ex) return { supabase, id: ex.id as string };
  const { data: novo } = await supabase.from("execucoes").insert({ treino_id: treinoId, aluno_id: u.user.id, progresso: 0 }).select("id").single();
  return { supabase, id: (novo?.id as string) ?? null };
}

export async function registrarSerie(treinoId: string, itemId: string, serie: number, reps: number | null, cargaKg: number | null, concluida: boolean, progresso: number) {
  const { supabase, id } = await execucaoDe(treinoId);
  if (!id) return { ok: false };
  if (concluida) {
    await supabase.from("series_registradas").upsert({ execucao_id: id, item_id: itemId, serie, reps, carga_kg: cargaKg, concluida: true },
      { onConflict: "execucao_id,item_id,serie" });
  } else {
    await supabase.from("series_registradas").delete().eq("execucao_id", id).eq("item_id", itemId).eq("serie", serie);
  }
  await supabase.from("execucoes").update({ progresso: Math.min(100, Math.round(progresso)) }).eq("id", id);
  return { ok: true };
}

export async function salvarProgresso(treinoId: string, progresso: number) {
  const { supabase, id } = await execucaoDe(treinoId);
  if (id) await supabase.from("execucoes").update({ progresso: Math.min(100, Math.round(progresso)) }).eq("id", id);
}
