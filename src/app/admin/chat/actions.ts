"use server";
import { requireAdmin } from "@/lib/auth";

export async function responderAluno(alunoId: string, d: { texto: string | null; video_path: string | null; duracao: number | null }) {
  const { supabase, perfil } = await requireAdmin();
  if (!d.texto && !d.video_path) return { erro: "Escreva algo ou anexe um vídeo." };
  if (d.video_path && !d.video_path.startsWith(`${alunoId}/`)) return { erro: "Vídeo inválido." };
  const { error } = await supabase.from("chat_mensagens").insert({
    aluno_id: alunoId, autor_id: perfil.id, texto: d.texto?.slice(0, 2000) ?? null, video_path: d.video_path, video_duracao_seg: d.duracao,
  });
  return error ? { erro: "Não foi possível enviar." } : {};
}
