import Link from "next/link";
import { X } from "lucide-react";
import { requireAluno } from "@/lib/auth";
import { hoje } from "@/lib/datas";
import { carregarConversa, paraView, resumoTreino } from "@/lib/chat";
import { ChatThread } from "@/components/chat-thread";
import { enviarMensagemAluno } from "./actions";

export default async function Chat({ searchParams }: { searchParams: Promise<{ treino?: string }> }) {
  const { supabase, perfil } = await requireAluno();
  const { treino } = await searchParams;
  // Contexto: treino informado (botão "Dúvida") ou o treino de hoje
  const q = supabase.from("treinos").select("id,titulo,data").eq("aluno_id", perfil.id).neq("modalidade", "descanso");
  const { data: t } = treino ? await q.eq("id", treino).maybeSingle() : await q.eq("data", hoje()).order("ordem").limit(1).maybeSingle();
  const contexto = t ? { resumo: resumoTreino(t), treino_id: t.id } : null;
  const msgs = paraView(await carregarConversa(supabase, perfil.id), perfil.id);
  const enviar = enviarMensagemAluno.bind(null, contexto);

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href={treino ? `/treinos/${treino}` : "/inicio"} aria-label="Fechar chat" className="flex size-10 items-center justify-center rounded-full bg-surface">
          <X size={20} aria-hidden />
        </Link>
        <div><h1 className="font-bold">Treinador THZ</h1><p className="text-xs text-sub">Responde assim que puder</p></div>
      </div>
      <ChatThread msgs={msgs} enviar={enviar} pastaVideo={perfil.id} permiteVideo contexto={contexto?.resumo} />
    </>
  );
}
