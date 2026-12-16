"use client";
import Link from "next/link";
import { useActionState } from "react";
import { criarAluno, type EstadoNovo } from "./actions";

const campo = "h-11 rounded-lg border border-line bg-bg px-3 text-[15px] outline-none focus:border-lime-ink";
function F({ label, name, type = "text", ajuda, ...rest }: { label: string; name: string; type?: string; ajuda?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-sub">{label}</span>
      <input name={name} type={type} className={campo} {...rest} />
      {ajuda && <span className="text-xs text-sub">{ajuda}</span>}
    </label>
  );
}
function Check({ name, value, label, sub, def = false }: { name: string; value: string; label: string; sub?: string; def?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-line p-3 has-[:checked]:bg-raised">
      <input type="checkbox" name={name} value={value} defaultChecked={def} className="mt-0.5 size-5 accent-[var(--lime-ink)]" />
      <span><span className="block text-sm font-semibold">{label}</span>{sub && <span className="text-xs text-sub">{sub}</span>}</span>
    </label>
  );
}
function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] bg-surface p-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">{titulo}</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">{children}</div>
    </section>
  );
}

export function NovoAlunoForm() {
  const [estado, acao, enviando] = useActionState(criarAluno, {} as EstadoNovo);
  return (
    <form action={acao} className="flex flex-col gap-6">
      <Secao titulo="Dados pessoais">
        <F label="Nome completo" name="nome" required />
        <F label="E-mail (login sem senha)" name="email" type="email" required />
        <F label="Data de nascimento" name="nascimento" type="date" ajuda="A idade é calculada automaticamente" />
        <F label="Altura (m ou cm)" name="altura" inputMode="decimal" placeholder="1,68" />
        <F label="Peso atual (kg)" name="peso" inputMode="decimal" placeholder="66,2" ajuda="Primeiro registro do histórico" />
      </Secao>
      <Secao titulo="Modalidades ativas">
        <Check name="modalidades" value="musculacao" label="Musculação" sub="Força, hipertrofia e potência" />
        <Check name="modalidades" value="corrida" label="Corrida" sub="Pace, tiros e rodagens" />
        <Check name="modalidades" value="mobilidade" label="Mobilidade" sub="Prevenção e recuperação" />
      </Secao>
      <Secao titulo="Plano">
        <F label="Nome do plano" name="plano" placeholder="Mensal" />
        <F label="Valor (R$)" name="valor" inputMode="decimal" placeholder="0,00" ajuda="Use 0 para plano gratuito" />
        <F label="Vencimento" name="vencimento" type="date" ajuda="Você recebe aviso antes e no vencimento" />
      </Secao>
      <Secao titulo="Lesões e restrições">
        <label className="col-span-full flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-sub">O que o aluno relatou</span>
          <textarea name="lesoes" rows={3} className="rounded-lg border border-line bg-bg p-3 text-[15px] outline-none focus:border-lime-ink" />
        </label>
      </Secao>
      <Secao titulo="Gráficos da aba Progresso">
        <Check name="graficos" value="consistencia" label="Consistência" sub="Padrão para todos" def />
        <Check name="graficos" value="peso" label="Evolução de peso" sub="Padrão para todos" def />
        <Check name="graficos" value="atividade" label="Atividade geral" sub="Padrão para todos" def />
        <Check name="graficos" value="forca_carga_total" label="Força · carga total por exercício/músculo" />
        <Check name="graficos" value="forca_prs" label="Força · cargas e PRs" />
        <Check name="graficos" value="corrida_km" label="Corrida · km por semana/mês" />
        <Check name="graficos" value="corrida_pace" label="Corrida · pace em 5, 10, 21 km" />
        <Check name="graficos" value="corrida_prs" label="Corrida · consistência e PRs" />
      </Secao>
      {estado.erro && <p role="alert" className="font-semibold text-urgent">{estado.erro}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/admin" className="flex h-12 items-center rounded-full px-5 font-semibold shadow-[inset_0_0_0_1.5px_var(--sub)]">Cancelar</Link>
        <button disabled={enviando} className="h-12 rounded-full bg-lime px-6 font-semibold text-on-accent disabled:opacity-60">
          {enviando ? "Criando…" : "Criar aluno"}
        </button>
      </div>
    </form>
  );
}
