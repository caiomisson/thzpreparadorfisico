export const MOD = {
  musculacao: { label: "Musculação", cls: "bg-lime-soft text-lime-ink" },
  corrida: { label: "Corrida", cls: "bg-cyan-soft text-cyan-ink" },
  mobilidade: { label: "Mobilidade", cls: "bg-ink-soft text-ink" },
  descanso: { label: "Descanso", cls: "bg-ink-soft text-sub" },
  leve: { label: "Leve", cls: "bg-ink-soft text-sub" },
} as const;
export type Modalidade = keyof typeof MOD;

export function Tag({ mod }: { mod: Modalidade }) {
  const m = MOD[mod] ?? MOD.leve;
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] ${m.cls}`}>
      {m.label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[20px] bg-surface p-4 ${className}`}>{children}</div>;
}

export function PageTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h1 className="thz-title flex-1 text-[28px] leading-[30px]">{children}</h1>
      {right}
    </div>
  );
}

export function EmBreve({ etapa, children }: { etapa: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="thz-overline">Em construção · {etapa}</span>
      <p className="text-sm text-sub">{children}</p>
    </Card>
  );
}
