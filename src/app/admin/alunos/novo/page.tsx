import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { AlunoForm } from "@/components/admin/aluno-form";
import { criarAluno } from "./actions";

export default async function NovoAluno() {
  await requireAdmin();
  return (
    <>
      <AdminTitle>Novo aluno</AdminTitle>
      <p className="-mt-3 text-sm text-sub">Preencha após a entrevista. O aluno entra só com este e-mail — sem senha e sem código.</p>
      <AlunoForm acao={criarAluno} />
    </>
  );
}
