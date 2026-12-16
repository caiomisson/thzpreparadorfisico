"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { kmSegmentos } from "@/lib/ritmos";

export type EstadoTreino = { erro?: string };
const MODS = ["musculacao", "corrida", "mobilidade", "descanso", "leve"];
const TIPOS = ["aquecimento", "estimulo", "pausa", "desaquecimento", "continuo"];

export async function salvarTreino(treinoId: string | null, alunoId: string, _: EstadoTreino, f: FormData): Promise<EstadoTreino> {
  const { supabase } = await requireAdmin();
  const s = (k: string) => String(f.get(k) ?? "").trim() || null;
  const data = s("data"); const modalidade = s("modalidade");
  if (!data || !modalidade || !MODS.includes(modalidade)) return { erro: "Informe a data e o tipo do treino." };

  const { data: bloco } = await supabase.from("blocos").select("id,inicio,semanas").eq("aluno_id", alunoId).lte("inicio", data)
    .order("inicio", { ascending: false }).limit(1).maybeSingle();
  const fim = bloco ? new Date(new Date(bloco.inicio + "T00:00:00Z").getTime() + (bloco.semanas * 7 - 1) * 86400000).toISOString().slice(0, 10) : null;
  if (!bloco || !fim || data > fim) return { erro: "Não há bloco cobrindo essa data. Crie um bloco (1 a 4 semanas) antes." };

  type Seg = { tipo: string; nome: string; estimulo_id: string | null; repeticoes: number; distancia_m: number; descricao: string | null };
  let segs: Seg[] = [];
  try { segs = JSON.parse(String(f.get("segs") ?? "[]")); } catch { return { erro: "Segmentos inválidos." }; }
  segs = modalidade === "corrida" ? segs.filter((x) => TIPOS.includes(x.tipo) && x.distancia_m > 0) : [];
  const km = segs.length ? Math.round(kmSegmentos(segs) * 1000) / 1000 : null;
  const titulo = s("titulo") ?? (modalidade === "descanso" ? "Descanso" : modalidade === "leve" ? "Leve" : null);
  if (!titulo) return { erro: "Dê um título ao treino." };

  const campos = {
    bloco_id: bloco.id, aluno_id: alunoId, data, modalidade, titulo, descricao: s("descricao"),
    metodo: s("metodo"), objetivo: s("objetivo"), fc_preferencial: s("fc_preferencial"), indicador: s("indicador"),
    km_planejado: km, duracao_min: f.get("duracao_min") ? Number(f.get("duracao_min")) || null : null,
  };
  let id = treinoId;
  if (id) {
    const { error } = await supabase.from("treinos").update(campos).eq("id", id);
    if (error) return { erro: "Não foi possível salvar." };
    await supabase.from("treino_corrida").delete().eq("treino_id", id);
  } else {
    const { data: novo, error } = await supabase.from("treinos").insert(campos).select("id").single();
    if (error || !novo) return { erro: "Não foi possível criar o treino." };
    id = novo.id;
  }
  if (segs.length) {
    await supabase.from("treino_corrida").insert(segs.map((x, i) => ({
      treino_id: id, ordem: i + 1, tipo: x.tipo, nome: x.nome || x.tipo, estimulo_id: x.estimulo_id || null,
      repeticoes: Math.max(1, Math.round(x.repeticoes || 1)), distancia_m: Math.round(x.distancia_m), descricao: x.descricao || null,
    })));
  }
  revalidatePath(`/admin/prescricao/${alunoId}`);
  redirect(`/admin/prescricao/${alunoId}`);
}

export async function excluirTreino(treinoId: string, alunoId: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("treinos").delete().eq("id", treinoId);
  revalidatePath(`/admin/prescricao/${alunoId}`);
  redirect(`/admin/prescricao/${alunoId}`);
}
