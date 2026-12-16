import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Kpi } from "@/components/admin/ui";

export default async function Financas() {
  const { supabase } = await requireAdmin();
  const [{ data: atuais }, { data: todas }] = await Promise.all([
    supabase.from("assinatura_atual").select("valor,status,plano_nome"),
    supabase.from("assinaturas").select("valor,inicio").order("inicio"),
  ]);
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const ativos = (atuais ?? []).filter((a) => a.status !== "bloqueado");
  const porMes = new Map<string, number>();
  (todas ?? []).forEach((a) => porMes.set(a.inicio.slice(0, 7), (porMes.get(a.inicio.slice(0, 7)) ?? 0) + Number(a.valor)));
  const meses = [...porMes.entries()].slice(-6);
  const max = Math.max(1, ...meses.map(([, v]) => v));
  const mesAtual = new Date().toISOString().slice(0, 7);
  const porPlano = new Map<string, number>();
  ativos.forEach((a) => porPlano.set(a.plano_nome, (porPlano.get(a.plano_nome) ?? 0) + 1));

  return (
    <>
      <AdminTitle>Finanças</AdminTitle>
      <div className="flex flex-wrap gap-4">
        <Kpi label="Clientes ativos" valor={ativos.length} sub={`${ativos.filter((a) => Number(a.valor) === 0).length} com plano gratuito`} />
        <Kpi label="Entradas no mês" valor={brl(porMes.get(mesAtual) ?? 0)} sub="conforme valores dos planos" cor="text-lime-ink" />
        <Kpi label="A vencer / vencidos" valor={`${(atuais ?? []).filter((a) => a.status === "a_vencer").length} / ${(atuais ?? []).filter((a) => a.status === "vencido").length}`} sub="precisam de atenção" cor="text-warning" />
      </div>
      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-[320px] flex-[2] flex-col gap-4 rounded-[20px] bg-surface p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Entradas por mês</h2>
          {meses.length === 0 ? <p className="text-sm text-sub">Sem entradas ainda.</p> : (
            <div className="flex h-56 items-end gap-4 border-b border-line pb-1">
              {meses.map(([m, v]) => (
                <div key={m} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-xs text-sub">{brl(v)}</span>
                  <div className={`w-full max-w-14 rounded-t-[10px] rounded-b ${m === mesAtual ? "bg-lime" : "bg-cyan"}`} style={{ height: `${Math.max(4, (v / max) * 170)}px` }} />
                  <span className="text-xs text-sub">{m.slice(5)}/{m.slice(2, 4)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="flex min-w-[260px] flex-1 flex-col gap-3 rounded-[20px] bg-surface p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Clientes por plano</h2>
          {[...porPlano.entries()].map(([p, n]) => (
            <div key={p} className="flex justify-between text-sm"><span>{p}</span><b>{n}</b></div>
          ))}
        </section>
      </div>
    </>
  );
}
