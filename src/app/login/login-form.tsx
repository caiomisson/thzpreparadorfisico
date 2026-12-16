"use client";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { entrar, type EstadoLogin } from "./actions";

const campo = "h-12 rounded-lg border border-line bg-surface px-4 text-base outline-none focus:border-lime-ink";

export function LoginForm() {
  const [estado, acao, enviando] = useActionState(entrar, { etapa: "email" } as EstadoLogin);
  const pedeSenha = estado.etapa === "senha";
  return (
    <form action={acao} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-sub">E-mail cadastrado</span>
        <input name="email" type="email" required autoComplete="email" inputMode="email"
          defaultValue={estado.email} readOnly={pedeSenha} placeholder="voce@email.com" className={campo} />
      </label>
      {pedeSenha && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-sub">Senha do treinador</span>
          <input name="senha" type="password" required autoComplete="current-password" autoFocus className={campo} />
        </label>
      )}
      {estado.erro && <p role="alert" className="text-sm font-medium text-urgent">{estado.erro}</p>}
      <button disabled={enviando}
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-lime font-semibold text-on-accent disabled:opacity-60">
        {enviando ? "Entrando…" : "Entrar"} {!enviando && <ArrowRight size={18} aria-hidden />}
      </button>
    </form>
  );
}
