import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { EmBreve } from "@/components/ui";

export default async function Exercicios() {
  await requireAdmin();
  return (<><AdminTitle>Exercícios e vídeos</AdminTitle>
    <EmBreve etapa="Etapa 4">Cadastro de exercícios com vídeo por link (e depois upload direto). Tabela e armazenamento já criados.</EmBreve></>);
}
