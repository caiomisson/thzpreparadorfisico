import Link from "next/link";
import { X } from "lucide-react";
import { requireAluno } from "@/lib/auth";
import { EmBreve } from "@/components/ui";

export default async function Chat() {
  await requireAluno();
  return (
    <>
      <div className="flex items-center gap-3">
        <Link href="/inicio" aria-label="Fechar chat" className="flex size-10 items-center justify-center rounded-full bg-surface">
          <X size={20} aria-hidden />
        </Link>
        <h1 className="font-bold">Treinador THZ</h1>
      </div>
      <EmBreve etapa="Etapa 3">Chat com vídeo de até 15 segundos. Mensagens e vídeos somem 24h após o envio.</EmBreve>
    </>
  );
}
