import { Lock, LockOpen } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, StatusPlano, td, th } from "@/components/admin/ui";
import { alternarBloqueio } from "./actions";

const ORDEM: Record<string, number> = { vencido: 0, a_vencer: 1, bloqueado: 2, ativo: 3, gratuito: 4 };

export default async function Planos() {
  const { supabase } = await requireAdmin();
  const [{ data: subs }, { data: alunos }] = await Promise.all([
    supabase.from("assinatura_atual").select("id,aluno_id,plano_nome,valor,vencimento,status,bloqueada"),
    supabase.from("profiles").select("id,nome").eq("role", "aluno"),
  ]);
  const nome = new Map((alunos ?? []).map((a) => [a.id, a.nome]));
  const lista = [...(subs ?? [])].sort((a, b) => (ORDEM[a.status] ?? 9) - (ORDEM[b.status] ?? 9));
  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <>
      <AdminTitle>Planos</AdminTitle>
      <p className="-mt-3 text-sm text-sub">O sistema avisa quando um plano está a vencer ou venceu. Quem bloqueia é você.</p>
      <div className="overflow-x-auto rounded-[20px] bg-surface">
        <table className="w-full border-collapse text-sm">
          <thead><tr>{["Aluno", "Plano", "Valor", "Vencimento", "Status", "Ação"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td className={td} colSpan={6}>Nenhum plano cadastrado.</td></tr>}
            {lista.map((s) => (
              <tr key={s.id}>
                <td className={`${td} font-semibold`}>{nome.get(s.aluno_id) || "—"}</td>
                <td className={td}>{s.plano_nome}</td>
                <td className={td}>{brl(Number(s.valor))}</td>
                <td className={td}>{s.vencimento ? s.vencimento.split("-").reverse().join("/") : "—"}</td>
                <td className={td}><StatusPlano status={s.status} /></td>
                <td className={td}>
                  <form action={alternarBloqueio}>
                    <input type="hidden" name="assinatura_id" value={s.id} />
                    <input type="hidden" name="bloquear" value={s.bloqueada ? "0" : "1"} />
                    {s.bloqueada ? (
                      <button className="flex h-9 items-center gap-1.5 rounded-full bg-raised px-3.5 text-[13px] font-semibold"><LockOpen size={15} aria-hidden /> Desbloquear</button>
                    ) : (
                      <button className="flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)]"><Lock size={15} aria-hidden /> Bloquear plano</button>
                    )}
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
