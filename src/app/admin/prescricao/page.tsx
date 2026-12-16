import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { Tag, type Modalidade } from "@/components/ui";

export default async function Prescricao() {
  const { supabase } = await requireAdmin();
  const [{ data: alunos }, { data: ciclos }] = await Promise.all([
    supabase.from("profiles").select("id,nome,email,modalidades").eq("role", "aluno").order("nome"),
    supabase.from("ciclos").select("aluno_id,titulo,prova_data").order("inicio", { ascending: false }),
  ]);
  const cic = new Map<string, { titulo: string; prova_data: string | null }>();
  (ciclos ?? []).forEach((c) => { if (!cic.has(c.aluno_id)) cic.set(c.aluno_id, c); });
  return (
    <>
      <AdminTitle>Prescrição</AdminTitle>
      <p className="-mt-3 text-sm text-sub">Escolha o aluno para montar ciclos, blocos de 1 a 4 semanas e os treinos de cada dia.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {(alunos ?? []).map((a) => {
          const c = cic.get(a.id);
          return (
            <Link key={a.id} href={`/admin/prescricao/${a.id}`} className="flex items-center gap-3 rounded-[20px] bg-surface p-5 hover:bg-raised">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.nome || a.email}</p>
                <p className="text-[13px] text-sub">{c ? `${c.titulo}${c.prova_data ? ` · prova ${c.prova_data.split("-").reverse().join("/")}` : ""}` : "Sem ciclo"}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{a.modalidades.map((m: string) => <Tag key={m} mod={m as Modalidade} />)}</div>
              </div>
              <ChevronRight size={20} className="text-sub" aria-hidden />
            </Link>
          );
        })}
        {(alunos ?? []).length === 0 && <p className="text-sm text-sub">Cadastre um aluno primeiro.</p>}
      </div>
    </>
  );
}
