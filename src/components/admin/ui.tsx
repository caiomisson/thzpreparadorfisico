import Link from "next/link";

export function AdminTitle({ children, acao }: { children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <h1 className="thz-title flex-1 text-[34px] leading-9">{children}</h1>
      {acao}
    </div>
  );
}

export function Kpi({ label, valor, sub, cor = "text-ink" }: { label: string; valor: React.ReactNode; sub: string; cor?: string }) {
  return (
    <div className="min-w-[200px] flex-1 rounded-[20px] bg-surface p-5">
      <p className="thz-overline">{label}</p>
      <p className={`thz-num mt-1.5 text-[34px] leading-10 ${cor}`}>{valor}</p>
      <p className="text-[13px] text-sub">{sub}</p>
    </div>
  );
}

export function BotaoLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-on-accent">
      {children}
    </Link>
  );
}

export const STATUS_PLANO: Record<string, { label: string; cls: string }> = {
  ativo: { label: "Ativo", cls: "text-lime-ink" },
  gratuito: { label: "Gratuito", cls: "text-lime-ink" },
  a_vencer: { label: "A vencer", cls: "text-warning" },
  vencido: { label: "Vencido", cls: "text-urgent" },
  bloqueado: { label: "Bloqueado", cls: "text-sub" },
};

export function StatusPlano({ status }: { status?: string }) {
  const s = STATUS_PLANO[status ?? ""] ?? { label: "Sem plano", cls: "text-sub" };
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full bg-raised px-2.5 text-xs font-semibold ${s.cls}`}>
      <span className="size-1.5 rounded-full bg-current" />{s.label}
    </span>
  );
}

export const th = "whitespace-nowrap border-b border-line px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-sub";
export const td = "border-b border-line px-4 py-3.5 align-middle";
