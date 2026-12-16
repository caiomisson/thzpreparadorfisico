"use client";
import { useActionState, useState } from "react";
import { Copy } from "lucide-react";
import type { EstadoDuplicar } from "./actions";

export function DuplicarTreino({ acao }: { acao: (e: EstadoDuplicar, f: FormData) => Promise<EstadoDuplicar> }) {
  const [estado, enviar, pend] = useActionState(acao, {} as EstadoDuplicar);
  const [datas, setDatas] = useState<string[]>([""]);
  return (
    <form action={enviar} className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
      <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold"><Copy size={18} aria-hidden /> Duplicar este treino</h2>
      <input type="hidden" name="datas" value={datas.join(",")} />
      <div className="flex flex-wrap items-center gap-2">
        {datas.map((d, i) => (
          <input key={i} type="date" value={d} aria-label={`Data de destino ${i + 1}`} onChange={(e) => setDatas(datas.map((x, k) => (k === i ? e.target.value : x)))}
            className="h-10 rounded-lg border border-line bg-bg px-3 text-sm" />
        ))}
        <button type="button" onClick={() => setDatas([...datas, ""])} className="h-10 rounded-full bg-raised px-4 text-sm font-semibold">+ outra data</button>
        <button disabled={pend} className="h-10 rounded-full bg-lime px-5 text-sm font-semibold text-on-accent disabled:opacity-60">{pend ? "Duplicando…" : "Duplicar"}</button>
      </div>
      {estado.erro && <p role="alert" className="text-sm font-semibold text-urgent">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm font-semibold text-lime-ink">{estado.ok}</p>}
    </form>
  );
}
