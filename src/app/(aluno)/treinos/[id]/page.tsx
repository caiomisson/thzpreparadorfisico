import { notFound } from "next/navigation";
import { requireAluno } from "@/lib/auth";
import { EmBreve, PageTitle, Tag, type Modalidade } from "@/components/ui";

export default async function Treino({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAluno();
  const { data: t } = await supabase.from("treinos").select("*").eq("id", id).maybeSingle();
  if (!t) notFound();
  return (
    <>
      <PageTitle>{t.titulo}</PageTitle>
      <Tag mod={t.modalidade as Modalidade} />
      {t.descricao && <p className="text-sm">{t.descricao}</p>}
      <EmBreve etapa="Etapa 3">Execução guiada (cargas, cronômetro, blocos de corrida, timer de mobilidade e PSE).</EmBreve>
    </>
  );
}
