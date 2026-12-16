import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Tag, type Modalidade } from "@/components/ui";
import { AdminTitle, BotaoLink, Kpi, StatusPlano, td, th } from "@/components/admin/ui";
import { hoje } from "@/lib/datas";

export default async function AdminAlunos() {
  const { supabase } = await requireAdmin();
  const [{ data: alunos }, { data: planos }, { data: checkins }] = await Promise.all([
    supabase.from("profiles").select("id,nome,email,modalidades").eq("role", "aluno").order("nome"),
    supabase.from("assinatura_atual").select("aluno_id,plano_nome,valor,vencimento,status"),
    supabase.from("checkins").select("aluno_id,data,baixo").order("data", { ascending: false }).limit(500),
  ]);
  const plano = new Map((planos ?? []).map((p) => [p.aluno_id, p]));
  const ultimo = new Map<string, { data: string; baixo: boolean }>();
  (checkins ?? []).forEach((c) => { if (!ultimo.has(c.aluno_id)) ultimo.set(c.aluno_id, c); });
  const lista = alunos ?? [];
  const conta = (s: string) => (planos ?? []).filter((p) => p.status === s).length;
  const reavaliar = (checkins ?? []).filter((c) => c.data === hoje() && c.baixo).length;
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <AdminTitle acao={<BotaoLink href="/admin/alunos/novo"><Plus size={18} aria-hidden /> Novo aluno</BotaoLink>}>Alunos</AdminTitle>
      <div className="flex flex-wrap gap-4">
        <Kpi label="Alunos" valor={lista.length} sub={`${lista.length - conta("bloqueado")} com acesso liberado`} />
        <Kpi label="Reavaliar hoje" valor={reavaliar} sub="check-ins com prontidão baixa" cor="text-warning" />
        <Kpi label="Planos a vencer" valor={conta("a_vencer")} sub="nos próximos dias" cor="text-warning" />
        <Kpi label="Planos vencidos" valor={conta("vencido")} sub="aguardando sua decisão" cor="text-urgent" />
      </div>
      <div className="overflow-x-auto rounded-[20px] bg-surface">
        <table className="w-full border-collapse text-sm">
          <thead><tr>{["Aluno", "Modalidades", "Plano", "Status", "Vencimento", "Último check-in"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td className={td} colSpan={6}>Nenhum aluno ainda. Use “Novo aluno” depois da entrevista.</td></tr>}
            {lista.map((a) => {
              const p = plano.get(a.id); const c = ultimo.get(a.id);
              return (
                <tr key={a.id}>
                  <td className={td}><Link href={`/admin/alunos/${a.id}`} className="group flex items-center gap-2"><span><span className="block font-semibold group-hover:underline">{a.nome || "—"}</span><span className="text-xs text-sub">{a.email}</span></span><Pencil size={14} className="text-sub" aria-label="Editar" /></Link></td>
                  <td className={td}><div className="flex flex-wrap gap-1.5">{a.modalidades.map((m: string) => <Tag key={m} mod={m as Modalidade} />)}</div></td>
                  <td className={td}>{p ? `${p.plano_nome} · ${brl(Number(p.valor))}` : "—"}</td>
                  <td className={td}><StatusPlano status={p?.status} /></td>
                  <td className={td}>{p?.vencimento ? p.vencimento.split("-").reverse().join("/") : "—"}</td>
                  <td className={td}>{c ? <span className={c.baixo ? "font-semibold text-warning" : ""}>{c.data.split("-").reverse().join("/")}{c.baixo ? " · prontidão baixa" : ""}</span> : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
