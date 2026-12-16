"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";

export function ExcluirAluno({ nome, acao }: { nome: string; acao: () => Promise<void> }) {
  const [pendente, start] = useTransition();
  return (
    <button type="button" disabled={pendente}
      onClick={() => {
        if (confirm(`Excluir ${nome || "este aluno"}? Todos os dados dele (treinos, check-ins, peso, chat) serão apagados e não dá para desfazer.`)) start(() => acao());
      }}
      className="flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)] disabled:opacity-60">
      <Trash2 size={16} aria-hidden /> {pendente ? "Excluindo…" : "Excluir aluno"}
    </button>
  );
}
