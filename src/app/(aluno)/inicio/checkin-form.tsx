"use client";
import { useState } from "react";
import { BatteryLow, Moon, Zap } from "lucide-react";
import { salvarCheckin } from "./actions";

const ITENS = [
  { nome: "sono", label: "Sono", Icon: Moon },
  { nome: "energia", label: "Energia", Icon: Zap },
  { nome: "fadiga", label: "Fadiga", Icon: BatteryLow },
] as const;

export function CheckinForm() {
  const [v, setV] = useState<Record<string, number>>({});
  const completo = ITENS.every((i) => v[i.nome]);
  return (
    <form action={salvarCheckin} className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="thz-title text-[22px]">Check-in de hoje</h2>
        <span className="text-xs text-sub">1 = ruim · 5 = ótimo</span>
      </div>
      {ITENS.map(({ nome, label, Icon }) => (
        <fieldset key={nome} className="flex items-center gap-2.5">
          <legend className="sr-only">{label}</legend>
          <Icon size={18} className="text-sub" aria-hidden />
          <span className="w-[60px] text-[13px] font-medium" aria-hidden>{label}</span>
          <input type="hidden" name={nome} value={v[nome] ?? ""} />
          <div className="grid flex-1 grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={v[nome] === n} aria-label={`${label} ${n}`}
                onClick={() => setV({ ...v, [nome]: n })}
                className={`thz-num h-11 rounded-lg text-base ${v[nome] === n ? "bg-lime text-on-accent" : "bg-raised"}`}>
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <button disabled={!completo} className="h-12 rounded-full bg-lime font-semibold text-on-accent disabled:opacity-40">
        Enviar check-in
      </button>
    </form>
  );
}
