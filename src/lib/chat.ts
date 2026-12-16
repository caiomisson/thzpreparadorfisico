import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Msg = { id: string; autor_id: string; texto: string | null; video_url: string | null; video_duracao_seg: number | null;
  contexto: { resumo?: string } | null; created_at: string; expira_em: string };

/** Mensagens ainda válidas da conversa, com link temporário para os vídeos. */
export async function carregarConversa(supabase: SupabaseClient, alunoId: string): Promise<Msg[]> {
  const { data } = await supabase.from("chat_mensagens").select("*").eq("aluno_id", alunoId)
    .gt("expira_em", new Date().toISOString()).order("created_at");
  const msgs = data ?? [];
  const paths = msgs.map((m) => m.video_path).filter(Boolean) as string[];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: s } = await supabase.storage.from("chat-videos").createSignedUrls(paths, 60 * 60);
    (s ?? []).forEach((x) => { if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl); });
  }
  return msgs.map((m) => ({ id: m.id, autor_id: m.autor_id, texto: m.texto, video_url: m.video_path ? urls.get(m.video_path) ?? null : null,
    video_duracao_seg: m.video_duracao_seg, contexto: m.contexto, created_at: m.created_at, expira_em: m.expira_em }));
}

const FMT_HORA = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const FMT_DIA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** Prepara para exibição (meu = enviado por quem está vendo). */
export function paraView(msgs: Msg[], euId: string) {
  return msgs.map((m) => ({
    id: m.id, meu: m.autor_id === euId, texto: m.texto, video_url: m.video_url, video_duracao_seg: m.video_duracao_seg,
    resumo: m.contexto?.resumo ?? null, hora: FMT_HORA.format(new Date(m.created_at)), expira: FMT_DIA.format(new Date(m.expira_em)),
  }));
}

export function resumoTreino(t: { titulo: string; data: string }) {
  return `Treino ${t.data.slice(8)}/${t.data.slice(5, 7)} · ${t.titulo}`;
}
