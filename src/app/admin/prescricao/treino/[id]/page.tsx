import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { testeVigente, type Estimulo, type Teste } from "@/lib/ritmos";
import { paraItens, type SegDB } from "@/lib/estrutura";
import { duplicarTreino, excluirTreino, salvarTreino } from "./actions";
import { DuplicarTreino } from "./duplicar";
import { EditorTreino, type Exercicio, type ValoresTreino } from "./editor";

export default async function EditarTreino({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aluno?: string; data?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const novo = id === "novo";
  const { data: t } = novo ? { data: null } : await supabase.from("treinos").select("*").eq("id", id).maybeSingle();
  if (!novo && !t) notFound();
  const alunoId = (t?.aluno_id ?? sp.aluno) as string | undefined;
  if (!alunoId) notFound();
  const vazio = Promise.resolve({ data: [] as never[] });
  const [{ data: aluno }, { data: ests }, { data: testes }, { data: exs }, { data: segs }, { data: musc }, { data: mob }] = await Promise.all([
    supabase.from("profiles").select("nome,email").eq("id", alunoId).single(),
    supabase.from("estimulos_corrida").select("id,nome,pct_min,pct_max,fc_preferencial").eq("ativo", true).order("ordem"),
    supabase.from("testes_corrida").select("data,distancia_m,tempo_seg").eq("aluno_id", alunoId),
    supabase.from("exercicios").select("id,nome,modalidade,grupo_muscular").order("nome"),
    novo ? vazio : supabase.from("treino_corrida").select("*").eq("treino_id", id).order("ordem"),
    novo ? vazio : supabase.from("treino_musculacao").select("*").eq("treino_id", id).order("ordem"),
    novo ? vazio : supabase.from("treino_mobilidade").select("*").eq("treino_id", id).order("ordem"),
  ]);
  const data = t?.data ?? sp.data ?? new Date().toISOString().slice(0, 10);
  const inicial: ValoresTreino = {
    data, modalidade: t?.modalidade ?? "corrida", titulo: t?.titulo ?? "", descricao: t?.descricao ?? "",
    metodo: t?.metodo ?? "", objetivo: t?.objetivo ?? "", fc_preferencial: t?.fc_preferencial ?? "", indicador: t?.indicador ?? "",
    duracao_min: t?.duracao_min ? String(t.duracao_min) : "",
    itens: paraItens((segs ?? []) as SegDB[]),
    musc: (musc ?? []).map((m) => ({ exercicio_id: m.exercicio_id, series: m.series ?? 3, reps: m.reps ?? "", carga: m.carga ?? "", descanso_seg: m.descanso_seg ?? 90, cadencia: m.cadencia ?? "", observacao: m.observacao ?? "" })),
    mob: (mob ?? []).map((m) => ({ exercicio_id: m.exercicio_id, duracao_seg: m.duracao_seg, lado: m.lado ?? "", observacao: m.observacao ?? "" })),
  };
  return (
    <>
      <AdminTitle>{novo ? "Novo treino" : "Editar treino"}</AdminTitle>
      <p className="-mt-3 text-sm text-sub">{aluno?.nome || aluno?.email} · {data.split("-").reverse().join("/")}</p>
      <EditorTreino acao={salvarTreino.bind(null, novo ? null : id, alunoId)} inicial={inicial} estimulos={(ests as Estimulo[]) ?? []}
        exercicios={(exs as Exercicio[]) ?? []} teste={testeVigente((testes as Teste[]) ?? [], data)}
        excluir={novo ? undefined : excluirTreino.bind(null, id, alunoId)} voltar={`/admin/prescricao/${alunoId}?mes=${data.slice(0, 7)}`} />
      {!novo && <DuplicarTreino acao={duplicarTreino.bind(null, id, alunoId)} />}
    </>
  );
}
