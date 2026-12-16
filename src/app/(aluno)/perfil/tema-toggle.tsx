"use client";
import { useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { definirTema } from "./actions";

export function TemaToggle({ atual }: { atual: "claro" | "escuro" }) {
  const [pendente, start] = useTransition();
  const opcoes = [
    { v: "claro" as const, label: "Claro", Icon: Sun },
    { v: "escuro" as const, label: "Escuro", Icon: Moon },
  ];
  return (
    <div role="radiogroup" aria-label="Tema do app" className="flex gap-1 rounded-full bg-raised p-1">
      {opcoes.map(({ v, label, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={atual === v} disabled={pendente}
          onClick={() => {
            document.documentElement.dataset.theme = v;
            start(() => definirTema(v));
          }}
          className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold ${
            atual === v ? "bg-lime text-on-accent" : "text-sub"}`}>
          <Icon size={16} aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
