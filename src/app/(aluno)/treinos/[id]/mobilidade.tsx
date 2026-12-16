"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { VideoLoop } from "@/components/video-loop";
import { salvarProgresso } from "./actions";

export type EtapaMob = { nome: string; video: string | null; duracao_seg: number; lado: string | null; obs: string | null };

export function TimerMobilidade({ treinoId, itens }: { treinoId: string; itens: EtapaMob[] }) {
  const etapas = useMemo(() => itens.flatMap((i) => i.lado === "Cada lado"
    ? [{ ...i, lado: "Lado direito" }, { ...i, lado: "Lado esquerdo" }] : [i]), [itens]);
  const [st, setSt] = useState({ idx: 0, resta: etapas[0]?.duracao_seg ?? 0 });
  const [rodando, setRodando] = useState(false);
  const atual = useRef(st);
  useEffect(() => { atual.current = st; }, [st]);
  const { idx, resta } = st;
  const fim = idx >= etapas.length;
  const e = etapas[Math.min(idx, etapas.length - 1)];
  const setIdx = (i: number) => setSt({ idx: i, resta: etapas[i]?.duracao_seg ?? 0 });

  useEffect(() => {
    if (!rodando || fim) return;
    const t = window.setInterval(() => {
      const cur = atual.current;
      if (cur.resta > 1) { setSt({ ...cur, resta: cur.resta - 1 }); return; }
      navigator.vibrate?.(150);
      const prox = cur.idx + 1;
      void salvarProgresso(treinoId, (prox / etapas.length) * 100);
      setSt({ idx: prox, resta: etapas[prox]?.duracao_seg ?? 0 });
      if (prox >= etapas.length) setRodando(false);
    }, 1000);
    return () => window.clearInterval(t);
  }, [rodando, fim, etapas, treinoId]);

  if (!etapas.length) return <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Rotina sem exercícios.</p>;
  const r = 96; const c = 2 * Math.PI * r;
  const pct = fim ? 1 : 1 - resta / e.duracao_seg;
  const pular = () => { const p = idx + 1; setIdx(p); void salvarProgresso(treinoId, (p / etapas.length) * 100); };

  return (
    <section className="flex flex-col items-center gap-4 rounded-[20px] bg-surface p-5 text-center">
      {fim ? (
        <><p className="thz-title text-3xl">Rotina concluída</p><p className="text-sm text-sub">Registre como você se sentiu abaixo.</p>
          <button type="button" onClick={() => setIdx(0)} className="flex h-11 items-center gap-2 rounded-full bg-raised px-5 text-sm font-semibold"><RotateCcw size={16} aria-hidden /> Recomeçar</button></>
      ) : (<>
        <p className="thz-overline">{idx + 1} de {etapas.length}</p>
        <div><p className="font-[family-name:var(--font-display)] text-2xl font-bold">{e.nome}</p>
          <p className="text-[13px] text-sub">{[e.lado, e.obs].filter(Boolean).join(" · ")}</p></div>
        <div className="relative size-[220px]">
          <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label={`${resta} segundos restantes`}>
            <circle cx="110" cy="110" r={r} fill="none" stroke="var(--raised)" strokeWidth="12" />
            <circle cx="110" cy="110" r={r} fill="none" stroke="var(--ink)" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 110 110)" style={{ transition: "stroke-dashoffset 1s linear" }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="thz-title text-[56px] leading-[56px]">{Math.floor(resta / 60)}:{String(resta % 60).padStart(2, "0")}</span>
            <span className="text-xs text-sub">de {e.duracao_seg}s</span>
          </div>
        </div>
        <VideoLoop url={e.video} titulo={e.nome} />
        <div className="flex w-full gap-2.5">
          <button type="button" onClick={() => setRodando(!rodando)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-lime font-semibold text-on-accent">
            {rodando ? <><Pause size={18} aria-hidden /> Pausar</> : <><Play size={18} aria-hidden /> {idx === 0 && resta === e.duracao_seg ? "Começar" : "Continuar"}</>}
          </button>
          <button type="button" onClick={pular} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full font-semibold shadow-[inset_0_0_0_1.5px_var(--sub)]"><SkipForward size={18} aria-hidden /> Pular</button>
        </div>
        <p className="text-xs text-sub">O timer avança sozinho para o próximo exercício.</p>
      </>)}
    </section>
  );
}
