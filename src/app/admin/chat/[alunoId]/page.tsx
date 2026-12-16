import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { carregarConversa, paraView } from "@/lib/chat";
import { ChatThread } from "@/components/chat-thread";
import { responderAluno } from "../actions";

export default async function ConversaAluno({ params }: { params: Promise<{ alunoId: string }> }) {
  const { alunoId } = await params;
  const { supabase, perfil } = await requireAdmin();
  const { data: aluno } = await supabase.from("profiles").select("id,nome,email").eq("id", alunoId).maybeSingle();
  if (!aluno) notFound();
  const msgs = paraView(await carregarConversa(supabase, alunoId), perfil.id);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/chat" aria-label="Voltar" className="flex size-10 items-center justify-center rounded-full bg-surface"><ArrowLeft size={20} aria-hidden /></Link>
        <div className="flex-1"><h1 className="font-bold">{aluno.nome || aluno.email}</h1><p className="text-xs text-sub">{aluno.email}</p></div>
        <Link href={`/admin/prescricao/${alunoId}`} className="text-sm font-semibold text-lime-ink">Ver prescrição</Link>
      </div>
      <ChatThread msgs={msgs} enviar={responderAluno.bind(null, alunoId)} pastaVideo={alunoId} permiteVideo />
    </div>
  );
}
