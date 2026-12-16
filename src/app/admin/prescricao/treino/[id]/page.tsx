import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { testeVigente, type Estimulo, type Teste } from "@/lib/ritmos";
import { excluirTreino, salvarTreino } from "./actions";
import { EditorTreino, type ValoresTreino } from "./editor";

export default async function EditarTreino({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aluno?: string; data?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const novo = id === "novo";
  const { data: t } = novo ? { data: null } : await supabase.from("treinos").select("*").eq("id", id).maybeSingle();
  if (!novo && !t) notFound();
  const alunoId = (t?.aluno_id ?? sp.aluno) as string | undefined;
  if (!alunoId) notFound();
  const [{ data: aluno }, { data: ests }, { data: testes }, { data: segs }] = await Promise.all([
    supabase.from("profiles").select("nome,email").eq("id", alunoId).single(),
    supabase.from("estimulos_corrida").select("id,nome,pct_min,pct_max,fc_preferencial").eq("ativo", true).order("ordem"),
    supabase.from("testes_corrida").select("data,distancia_m,tempo_seg").eq("aluno_id", alunoId),
    novo ? Promise.resolve({ data: [] }) : supabase.from("treino_corrida").select("*").eq("treino_id", id).order("ordem"),
  ]);
  const data = t?.data ?? sp.data ?? new Date().toISOString().slice(0, 10);
  const inicial: ValoresTreino = {
    data, modalidade: t?.modalidade ?? "corrida", titulo: t?.titulo ?? "", descricao: t?.descricao ?? "",
    metodo: t?.metodo ?? "", objetivo: t?.objetivo ?? "", fc_preferencial: t?.fc_preferencial ?? "", indicador: t?.indicador ?? "",
    duracao_min: t?.duracao_min ? String(t.duracao_min) : "",
    segs: (segs ?? []).map((s) => ({ tipo: s.tipo, nome: s.nome, estimulo_id: s.estimulo_id, repeticoes: s.repeticoes ?? 1, distancia_m: s.distancia_m ?? 0, descricao: s.descricao })),
  };
  return (
    <>
      <AdminTitle>{novo ? "Novo treino" : "Editar treino"}</AdminTitle>
      <p className="-mt-3 text-sm text-sub">{aluno?.nome || aluno?.email} · {data.split("-").reverse().join("/")}</p>
      <EditorTreino acao={salvarTreino.bind(null, novo ? null : id, alunoId)} inicial={inicial} estimulos={(ests as Estimulo[]) ?? []}
        teste={testeVigente((testes as Teste[]) ?? [], data)} excluir={novo ? undefined : excluirTreino.bind(null, id, alunoId)}
        voltar={`/admin/prescricao/${alunoId}`} />
    </>
  );
}
