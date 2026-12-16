"use client";
import { useActionState, useState } from "react";
import { ESCALAS, rotuloEsforco, type Escala } from "@/lib/ritmos";
import type { EstadoRegistro } from "./actions";

type Inicial = { km_real?: number | null; min_reais?: number | null; fc_media?: number | null; fc_pico?: number | null;
  esforco?: number | null; recuperacao?: number | null; comentario?: string | null };
const campo = "h-11 w-full rounded-lg border border-line bg-bg px-3 text-center text-base font-semibold outline-none focus:border-lime-ink";

export function RegistroTreino({ acao, escala, corrida, comEsforco, inicial }: {
  acao: (e: EstadoRegistro, f: FormData) => Promise<EstadoRegistro>; escala: Escala; corrida: boolean; comEsforco: boolean; inicial?: Inicial | null;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {} as EstadoRegistro);
  const [esf, setEsf] = useState<number | null>(inicial?.esforco ?? null);
  const [rec, setRec] = useState<number | null>(inicial?.recuperacao ?? null);
  const e = ESCALAS[escala];
  const valores = Array.from({ length: e.max - e.min + 1 }, (_, i) => e.min + i);
  const min = inicial?.min_reais != null ? `${Math.floor(inicial.min_reais)}:${String(Math.round((inicial.min_reais % 1) * 60)).padStart(2, "0")}` : "";
  return (
    <form action={enviar} className="flex flex-col gap-4 rounded-[20px] bg-surface p-5">
      <h2 className="thz-title text-[22px]">{inicial ? "Seu registro" : comEsforco ? "Finalizar treino" : "Como você está hoje?"}</h2>
      {corrida && (
        <div className="grid grid-cols-2 gap-3">
          {[["km_real", "Km real", inicial?.km_real], ["min_reais", "Tempo (min ou mm:ss)", min], ["fc_media", "FC média", inicial?.fc_media], ["fc_pico", "FC pico", inicial?.fc_pico]].map(([n, l, v]) => (
            <label key={String(n)} className="flex flex-col gap-1">
              <span className="text-xs font-medium text-sub">{String(l)}</span>
              <input name={String(n)} inputMode="decimal" defaultValue={v == null ? "" : String(v).replace(".", ",")} className={campo} />
            </label>
          ))}
        </div>
      )}
      {comEsforco && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 flex w-full justify-between text-sm font-semibold">
            <span>Esforço da sessão · {e.nome}</span>
            {esf != null && <span className="text-lime-ink">{esf} · {rotuloEsforco(escala, esf)}</span>}
          </legend>
          <input type="hidden" name="esforco" value={esf ?? ""} />
          <div className="grid grid-cols-5 gap-1.5">
            {valores.map((v) => (
              <button key={v} type="button" aria-pressed={esf === v} onClick={() => setEsf(v)}
                className={`thz-num h-10 rounded-lg text-base ${esf === v ? "bg-lime text-on-accent" : "bg-raised"}`}>{v}</button>
            ))}
          </div>
          {escala === "borg20" && <p className="text-xs text-sub">Registre cerca de 30 min após terminar.</p>}
        </fieldset>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Recuperação (1 = ruim · 5 = ótima)</legend>
        <input type="hidden" name="recuperacao" value={rec ?? ""} />
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} type="button" aria-pressed={rec === v} onClick={() => setRec(v)}
              className={`thz-num h-10 rounded-lg text-base ${rec === v ? "bg-lime text-on-accent" : "bg-raised"}`}>{v}</button>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-sub">Observações</span>
        <textarea name="comentario" rows={2} defaultValue={inicial?.comentario ?? ""} className="rounded-lg border border-line bg-bg p-3 text-[15px] outline-none focus:border-lime-ink" />
      </label>
      {estado.erro && <p role="alert" className="text-sm font-semibold text-urgent">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm font-semibold text-lime-ink">Registro salvo.</p>}
      <button disabled={enviando} className="h-12 rounded-full bg-lime font-semibold text-on-accent disabled:opacity-60">
        {enviando ? "Salvando…" : inicial ? "Atualizar registro" : "Concluir e salvar"}
      </button>
    </form>
  );
}
