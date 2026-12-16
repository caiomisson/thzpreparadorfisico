"use client";
import { useActionState } from "react";
import { Mail } from "lucide-react";
import { confirmarCodigo, enviarCodigo, type EstadoLogin } from "./actions";

const inicial: EstadoLogin = { etapa: "email" };

export function LoginForm() {
  const [estadoEmail, enviar, enviando] = useActionState(enviarCodigo, inicial);
  const [estadoCodigo, confirmar, confirmando] = useActionState(confirmarCodigo, inicial);
  const naEtapaCodigo = estadoEmail.etapa === "codigo";

  if (!naEtapaCodigo) {
    return (
      <form action={enviar} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-sub">E-mail cadastrado</span>
          <input name="email" type="email" required autoComplete="email" inputMode="email"
            defaultValue={estadoEmail.email} placeholder="voce@email.com"
            className="h-12 rounded-lg border border-line bg-surface px-4 text-base outline-none focus:border-lime-ink" />
        </label>
        {estadoEmail.erro && <p role="alert" className="text-sm font-medium text-urgent">{estadoEmail.erro}</p>}
        <button disabled={enviando}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-lime font-semibold text-on-accent disabled:opacity-60">
          <Mail size={18} aria-hidden /> {enviando ? "Enviando…" : "Receber código"}
        </button>
      </form>
    );
  }

  const email = estadoEmail.email ?? "";
  return (
    <form action={confirmar} className="flex flex-col gap-3">
      <p className="rounded-xl bg-raised p-3 text-sm">{estadoEmail.aviso} Abra o link ou digite o código abaixo.</p>
      <input type="hidden" name="email" value={email} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-sub">Código</span>
        <input name="codigo" required inputMode="numeric" autoComplete="one-time-code" maxLength={10}
          className="thz-num h-14 rounded-lg border border-line bg-surface px-4 text-center text-2xl tracking-[0.3em] outline-none focus:border-lime-ink" />
      </label>
      {estadoCodigo.erro && <p role="alert" className="text-sm font-medium text-urgent">{estadoCodigo.erro}</p>}
      <button disabled={confirmando}
        className="h-12 rounded-full bg-lime font-semibold text-on-accent disabled:opacity-60">
        {confirmando ? "Confirmando…" : "Entrar"}
      </button>
    </form>
  );
}
