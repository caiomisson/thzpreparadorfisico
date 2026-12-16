import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { EmBreve } from "@/components/ui";

export default async function Prescricao() {
  await requireAdmin();
  return (<><AdminTitle>Prescrição</AdminTitle>
    <EmBreve etapa="Etapa 4">Blocos de 1, 2, 3 ou 4 semanas com treino livre por dia (Musculação, Corrida, Mobilidade, vários no mesmo dia, Descanso ou Leve). O banco de dados já está pronto para isso.</EmBreve></>);
}
