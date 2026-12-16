"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { kmPlanejado, paraSegmentos, type Item } from "@/lib/estrutura";
import { testeVigente, type Estimulo, type Teste } from "@/lib/ritmos";
import { blocoDaData, copiarTreinos } from "@/lib/treinos-admin";
import type { LinhaMob, LinhaMusc } from "./editor";

export type EstadoTreino = { erro?: string };
const MODS = ["musculacao", "corrida", "mobilidade", "descanso", "leve"];

function json<T>(f: FormData, k: string, padrao: T): T {
  try { return JSON.parse(String(f.get(k) ?? "")) as T; } catch { return padrao; }
}

export async function salvarTreino(treinoId: string | null, alunoId: string, _: EstadoTreino, f: FormData): Promise<EstadoTreino> {
  const { supabase } = await requireAdmin();
  const s = (k: string) => String(f.get(k) ?? "").trim() || null;
  const data = s("data"); const modalidade = s("modalidade");
  if (!data || !modalidade || !MODS.includes(modalidade)) return { erro: "Informe a data e o tipo do treino." };
  const bloco = await blocoDaData(supabase, alunoId, data);
  if (!bloco) return { erro: "Não há bloco cobrindo essa data. Crie um bloco (1 a 4 semanas) antes." };

  const segs = modalidade === "corrida" ? paraSegmentos(json<Item[]>(f, "itens", [])).filter((x) => x.distancia_m || x.duracao_seg) : [];
  const musc = modalidade === "musculacao" ? json<LinhaMusc[]>(f, "musc", []).filter((l) => l.exercicio_id) : [];
  const mob = modalidade === "mobilidade" ? json<LinhaMob[]>(f, "mob", []).filter((l) => l.exercicio_id && l.duracao_seg > 0) : [];
  let km: number | null = null;
  if (segs.length) {
    const [{ data: ests }, { data: testes }] = await Promise.all([
      supabase.from("estimulos_corrida").select("id,nome,pct_min,pct_max,fc_preferencial"),
      supabase.from("testes_corrida").select("data,distancia_m,tempo_seg").eq("aluno_id", alunoId),
    ]);
    km = kmPlanejado(segs, new Map((ests as Estimulo[]).map((e) => [e.id, e])), testeVigente((testes as Teste[]) ?? [], data)).km;
  }
  const titulo = s("titulo") ?? (modalidade === "descanso" ? "Descanso" : modalidade === "leve" ? "Leve" : null);
  if (!titulo) return { erro: "Dê um título ao treino." };
  const duracaoMob = mob.reduce((a, l) => a + l.duracao_seg * (l.lado === "Cada lado" ? 2 : 1), 0);

  const campos = {
    bloco_id: bloco.id, aluno_id: alunoId, data, modalidade, titulo, descricao: s("descricao"),
    metodo: s("metodo"), objetivo: s("objetivo"), fc_preferencial: s("fc_preferencial"), indicador: s("indicador"),
    km_planejado: km, duracao_min: s("duracao_min") ? Number(s("duracao_min")) || null : mob.length ? Math.ceil(duracaoMob / 60) : null,
  };
  let id = treinoId;
  if (id) {
    const { error } = await supabase.from("treinos").update(campos).eq("id", id);
    if (error) return { erro: "Não foi possível salvar." };
    await Promise.all([
      supabase.from("treino_corrida").delete().eq("treino_id", id),
      supabase.from("treino_musculacao").delete().eq("treino_id", id),
      supabase.from("treino_mobilidade").delete().eq("treino_id", id),
    ]);
  } else {
    const { data: novo, error } = await supabase.from("treinos").insert(campos).select("id").single();
    if (error || !novo) return { erro: "Não foi possível criar o treino." };
    id = novo.id;
  }
  if (segs.length) await supabase.from("treino_corrida").insert(segs.map((x, i) => ({ ...x, treino_id: id, ordem: i + 1 })));
  if (musc.length) await supabase.from("treino_musculacao").insert(musc.map((l, i) => ({
    treino_id: id, ordem: i + 1, exercicio_id: l.exercicio_id, series: l.series || null, reps: l.reps || null, carga: l.carga || null,
    descanso_seg: l.descanso_seg || null, cadencia: l.cadencia || null, observacao: l.observacao || null })));
  if (mob.length) await supabase.from("treino_mobilidade").insert(mob.map((l, i) => ({
    treino_id: id, ordem: i + 1, exercicio_id: l.exercicio_id, duracao_seg: l.duracao_seg, lado: l.lado || null, observacao: l.observacao || null })));
  revalidatePath(`/admin/prescricao/${alunoId}`);
  redirect(`/admin/prescricao/${alunoId}?mes=${data.slice(0, 7)}`);
}

export async function excluirTreino(treinoId: string, alunoId: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("treinos").delete().eq("id", treinoId);
  revalidatePath(`/admin/prescricao/${alunoId}`);
  redirect(`/admin/prescricao/${alunoId}`);
}

export type EstadoDuplicar = { erro?: string; ok?: string };
export async function duplicarTreino(treinoId: string, alunoId: string, _: EstadoDuplicar, f: FormData): Promise<EstadoDuplicar> {
  const { supabase } = await requireAdmin();
  const datas = String(f.get("datas") ?? "").split(",").map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
  if (!datas.length) return { erro: "Escolha a data de destino." };
  for (const d of datas) {
    const b = await blocoDaData(supabase, alunoId, d);
    if (!b) return { erro: `Não há bloco cobrindo ${d.split("-").reverse().join("/")}.` };
    await copiarTreinos(supabase, [treinoId], () => ({ data: d, bloco_id: b.id }));
  }
  revalidatePath(`/admin/prescricao/${alunoId}`);
  return { ok: datas.length === 1 ? "Treino duplicado." : `Treino duplicado em ${datas.length} datas.` };
}
