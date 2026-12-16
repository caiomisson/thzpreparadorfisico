"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Timer, X } from "lucide-react";
import { VideoLoop } from "@/components/video-loop";
import { registrarSerie } from "./actions";

export type ItemMusc = { id: string; nome: string; grupo: string | null; video: string | null; series: number; reps: string | null;
  carga: string | null; descanso_seg: number | null; obs: string | null };
type Feita = { reps: string; carga: string; ok: boolean };

export function ExecucaoMusculacao({ treinoId, itens, feitas: ini }: { treinoId: string; itens: ItemMusc[]; feitas: Record<string, Feita> }) {
  const [feitas, setFeitas] = useState<Record<string, Feita>>(ini);
  const [descanso, setDescanso] = useState<{ fim: number; total: number } | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const ref = useRef<number | null>(null);
  const total = useMemo(() => itens.reduce((a, i) => a + i.series, 0), [itens]);
  const ok = Object.values(feitas).filter((f) => f.ok).length;

  useEffect(() => {
    if (!descanso) return;
    ref.current = window.setInterval(() => {
      const agoraMs = Date.now();
      setAgora(agoraMs);
      if (agoraMs >= descanso.fim) { navigator.vibrate?.([200, 100, 200]); setDescanso(null); }
    }, 250);
    return () => { if (ref.current) window.clearInterval(ref.current); };
  }, [descanso]);
  const resta = descanso ? Math.max(0, Math.ceil((descanso.fim - agora) / 1000)) : 0;

  const num = (s: string) => { const v = Number(s.replace(",", ".").replace(/[^\d.]/g, "")); return Number.isFinite(v) && s.trim() ? v : null; };
  const marcar = (it: ItemMusc, s: number) => {
    const k = `${it.id}:${s}`;
    const atual = feitas[k] ?? { reps: (it.reps ?? "").match(/\d+/)?.[0] ?? "", carga: (it.carga ?? "").match(/[\d.,]+/)?.[0] ?? "", ok: false };
    const novo = { ...atual, ok: !atual.ok };
    const prox = { ...feitas, [k]: novo };
    setFeitas(prox);
    const feitosAgora = Object.values(prox).filter((f) => f.ok).length;
    void registrarSerie(treinoId, it.id, s, num(novo.reps), num(novo.carga), novo.ok, (feitosAgora / total) * 100);
    if (novo.ok && it.descanso_seg) { setAgora(Date.now()); setDescanso({ fim: Date.now() + it.descanso_seg * 1000, total: it.descanso_seg }); }
  };
  const editar = (it: ItemMusc, s: number, campo: "reps" | "carga", v: string) => {
    const k = `${it.id}:${s}`;
    setFeitas({ ...feitas, [k]: { ...(feitas[k] ?? { reps: "", carga: "", ok: false }), [campo]: v } });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-lime transition-all" style={{ width: `${total ? (ok / total) * 100 : 0}%` }} /></div>
        <span className="text-[13px] font-semibold text-sub">{ok}/{total} séries</span>
      </div>
      {itens.map((it, n) => (
        <section key={it.id} className="flex flex-col gap-3 rounded-[20px] bg-surface p-4">
          <VideoLoop url={it.video} titulo={it.nome} />
          <div>
            <p className="thz-overline">{n + 1} de {itens.length}{it.grupo ? ` · ${it.grupo}` : ""}</p>
            <h2 className="font-[family-name:var(--font-display)] text-[22px] font-bold leading-7">{it.nome}</h2>
            <p className="text-[13px] text-sub">{[`${it.series} séries`, it.reps && `${it.reps} reps`, it.carga && `carga ${it.carga}`, it.descanso_seg && `descanso ${it.descanso_seg}s`].filter(Boolean).join(" · ")}</p>
            {it.obs && <p className="mt-1 text-[13px]">{it.obs}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[44px_1fr_1.2fr_44px] gap-2 px-1 text-[11px] font-bold uppercase tracking-[0.08em] text-sub"><span>Série</span><span>Reps</span><span>Carga (kg)</span><span /></div>
            {Array.from({ length: it.series }, (_, i) => i + 1).map((s) => {
              const f = feitas[`${it.id}:${s}`];
              return (
                <div key={s} className={`grid grid-cols-[44px_1fr_1.2fr_44px] items-center gap-2 rounded-xl p-1 ${f?.ok ? "bg-lime-soft" : ""}`}>
                  <span className="thz-num pl-2 text-lg text-sub">{s}</span>
                  <input inputMode="numeric" aria-label={`Repetições da série ${s}`} value={f?.reps ?? (it.reps ?? "").match(/\d+/)?.[0] ?? ""}
                    onChange={(e) => editar(it, s, "reps", e.target.value)} className="h-11 rounded-lg border border-line bg-bg text-center text-base font-semibold" />
                  <input inputMode="decimal" aria-label={`Carga da série ${s}`} value={f?.carga ?? (it.carga ?? "").match(/[\d.,]+/)?.[0] ?? ""}
                    onChange={(e) => editar(it, s, "carga", e.target.value)} className="h-11 rounded-lg border border-line bg-bg text-center text-base font-semibold" />
                  <button type="button" aria-pressed={!!f?.ok} aria-label={f?.ok ? `Desmarcar série ${s}` : `Concluir série ${s}`} onClick={() => marcar(it, s)}
                    className={`flex size-11 items-center justify-center rounded-full ${f?.ok ? "bg-lime text-on-accent" : "shadow-[inset_0_0_0_1.5px_var(--sub)]"}`}>
                    {f?.ok && <Check size={20} aria-hidden />}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {descanso && (
        <div role="timer" aria-live="polite" className="fixed inset-x-4 z-30 mx-auto flex max-w-md items-center gap-4 rounded-[20px] bg-ink p-4 text-bg shadow-nav"
          style={{ bottom: "calc(96px + env(safe-area-inset-bottom))" }}>
          <Timer size={28} className="text-lime" aria-hidden />
          <div className="flex-1"><p className="text-xs opacity-70">Descanso</p>
            <p className="thz-num text-3xl leading-8">{Math.floor(resta / 60)}:{String(resta % 60).padStart(2, "0")}</p></div>
          <button type="button" onClick={() => setDescanso(null)} aria-label="Pular descanso" className="flex h-11 items-center gap-1.5 rounded-full bg-bg/15 px-4 text-sm font-semibold"><X size={16} aria-hidden /> Pular</button>
        </div>
      )}
    </div>
  );
}
