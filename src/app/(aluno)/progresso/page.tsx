import { requireAluno } from "@/lib/auth";
import { EmBreve, PageTitle } from "@/components/ui";

const NOMES: Record<string, string> = {
  consistencia: "Consistência", peso: "Evolução de peso", atividade: "Atividade geral",
  forca_carga_total: "Força · carga total", forca_prs: "Força · PRs",
  corrida_km: "Corrida · km por semana/mês", corrida_pace: "Corrida · pace por distância", corrida_prs: "Corrida · PRs",
};

export default async function Progresso() {
  const { perfil } = await requireAluno();
  return (
    <>
      <PageTitle>Progresso</PageTitle>
      <EmBreve etapa="Etapa 3">
        Gráficos habilitados pelo seu treinador: {perfil.graficos.map((g) => NOMES[g] ?? g).join(", ")}.
      </EmBreve>
    </>
  );
}
