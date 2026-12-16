"use server";
import { requireAluno } from "@/lib/auth";

export async function enviarMensagemAluno(contexto: { resumo: string; treino_id?: string } | null,
  d: { texto: string | null; video_path: string | null; duracao: number | null }) {
  const { supabase, perfil } = await requireAluno();
  if (!d.texto && !d.video_path) return { erro: "Escreva algo ou anexe um vídeo." };
  if (d.video_path && !d.video_path.startsWith(`${perfil.id}/`)) return { erro: "Vídeo inválido." };
  if (d.duracao != null && d.duracao > 15) return { erro: "O vídeo passa de 15 segundos." };
  const { error } = await supabase.from("chat_mensagens").insert({
    aluno_id: perfil.id, autor_id: perfil.id, texto: d.texto?.slice(0, 2000) ?? null,
    video_path: d.video_path, video_duracao_seg: d.duracao, contexto,
  });
  return error ? { erro: "Não foi possível enviar. Tente de novo." } : {};
}
