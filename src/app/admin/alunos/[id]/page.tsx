import { notFound } from "next/navigation";
import { idade, requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { AlunoForm } from "@/components/admin/aluno-form";
import { excluirAluno, salvarAluno } from "./actions";
import { ExcluirAluno } from "./excluir";

export default async function EditarAluno({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: p }, { data: peso }, { data: plano }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).eq("role", "aluno").maybeSingle(),
    supabase.from("peso_historico").select("peso_kg").eq("aluno_id", id).order("registrado_em", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("assinaturas").select("plano_nome,valor,vencimento").eq("aluno_id", id)
      .order("inicio", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!p) notFound();
  const br = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));
  const i = idade(p.data_nascimento);

  return (
    <>
      <AdminTitle acao={<ExcluirAluno nome={p.nome} acao={excluirAluno.bind(null, id)} />}>{p.nome || "Aluno"}</AdminTitle>
      <p className="-mt-3 text-sm text-sub">{p.email}{i != null ? ` · ${i} anos` : ""}</p>
      <AlunoForm editar acao={salvarAluno.bind(null, id)} inicial={{
        nome: p.nome, email: p.email, nascimento: p.data_nascimento ?? "",
        altura: p.altura_cm ? br(p.altura_cm / 100) : "", peso: br(peso?.peso_kg),
        modalidades: p.modalidades, graficos: p.graficos, lesoes: p.lesoes_restricoes ?? "",
        plano: plano?.plano_nome ?? "", valor: br(plano?.valor), vencimento: plano?.vencimento ?? "",
      }} />
    </>
  );
}
