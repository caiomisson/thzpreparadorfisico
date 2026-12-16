"use client";
import { useState } from "react";
import { CalendarSync, Copy, RefreshCw } from "lucide-react";

export function CalendarioCelular({ https, novoLink }: { https: string; novoLink: () => Promise<void> }) {
  const [copiado, setCopiado] = useState(false);
  const webcal = https.replace(/^https?:/, "webcal:");
  const google = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`;
  const btn = "flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold";
  return (
    <div className="flex flex-col gap-3 border-b border-line py-3">
      <div className="flex items-center gap-3"><CalendarSync size={18} aria-hidden /><span className="flex-1 text-sm font-semibold">Treinos no calendário do celular</span></div>
      <p className="text-[13px] text-sub">Os treinos publicados aparecem no seu calendário e atualizam sozinhos quando o treinador muda algo (o iPhone confere de tempos em tempos; o Google pode levar até 1 dia).</p>
      <div className="grid grid-cols-2 gap-2">
        <a href={webcal} className={`${btn} bg-lime text-on-accent`}>iPhone</a>
        <a href={google} target="_blank" rel="noreferrer" className={`${btn} bg-lime text-on-accent`}>Android / Google</a>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(https); setCopiado(true); } catch { setCopiado(false); } }}
          className={`${btn} flex-1 bg-raised`}><Copy size={16} aria-hidden />{copiado ? "Link copiado" : "Copiar link"}</button>
        <form action={novoLink} onSubmit={(e) => { if (!confirm("Gerar um novo link? O calendário já adicionado para de atualizar e você terá que adicionar de novo.")) e.preventDefault(); }}>
          <button className={`${btn} bg-raised text-sub`} aria-label="Gerar novo link do calendário"><RefreshCw size={16} aria-hidden />Novo link</button>
        </form>
      </div>
      <p className="text-xs text-sub">O link é pessoal: quem tiver o link vê seus treinos. Se compartilhou sem querer, gere um novo.</p>
    </div>
  );
}
