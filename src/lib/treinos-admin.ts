import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDias } from "./semanas";

/** Bloco do aluno que cobre a data (ou null). */
export async function blocoDaData(supabase: SupabaseClient, alunoId: string, data: string) {
  const { data: b } = await supabase.from("blocos").select("id,inicio,semanas").eq("aluno_id", alunoId).lte("inicio", data)
    .order("inicio", { ascending: false }).limit(1).maybeSingle();
  if (!b || data > addDias(b.inicio, b.semanas * 7 - 1)) return null;
  return b;
}

/** Copia treinos (com trechos e fichas) aplicando um deslocamento de dias e um novo bloco. */
export async function copiarTreinos(supabase: SupabaseClient, ids: string[], destino: (t: { data: string }) => { data: string; bloco_id: string }) {
  if (!ids.length) return;
  const { data: ts } = await supabase.from("treinos").select("*").in("id", ids);
  const [{ data: cor }, { data: mus }, { data: mob }] = await Promise.all([
    supabase.from("treino_corrida").select("*").in("treino_id", ids),
    supabase.from("treino_musculacao").select("*").in("treino_id", ids),
    supabase.from("treino_mobilidade").select("*").in("treino_id", ids),
  ]);
  for (const t of ts ?? []) {
    const { id: _old, created_at: _c, ...resto } = t;
    void _old; void _c;
    const { data: novo } = await supabase.from("treinos").insert({ ...resto, ...destino(t) }).select("id").single();
    if (!novo) continue;
    const limpar = <T extends { id?: string; treino_id: string }>(r: T) => { const { id: _i, ...x } = r; void _i; return { ...x, treino_id: novo.id }; };
    const c = (cor ?? []).filter((x) => x.treino_id === t.id).map(limpar);
    const m = (mus ?? []).filter((x) => x.treino_id === t.id).map(limpar);
    const o = (mob ?? []).filter((x) => x.treino_id === t.id).map(limpar);
    if (c.length) await supabase.from("treino_corrida").insert(c);
    if (m.length) await supabase.from("treino_musculacao").insert(m);
    if (o.length) await supabase.from("treino_mobilidade").insert(o);
  }
}
