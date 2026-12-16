"use client";
import Link from "next/link";
import { useActionState } from "react";

export type EstadoAluno = { erro?: string; ok?: string };
export type ValoresAluno = {
  nome?: string; email?: string; nascimento?: string; altura?: string; peso?: string;
  modalidades?: string[]; plano?: string; valor?: string; vencimento?: string; lesoes?: string; graficos?: string[];
};
type Acao = (estado: EstadoAluno, form: FormData) => Promise<EstadoAluno>;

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

const GRAFICOS = [
  ["consistencia", "Consistência", "Padrão para todos"], ["peso", "Evolução de peso", "Padrão para todos"],
  ["atividade", "Atividade geral", "Padrão para todos"], ["forca_carga_total", "Força · carga total por exercício/músculo", ""],
  ["forca_prs", "Força · cargas e PRs", ""], ["corrida_km", "Corrida · km por semana/mês", ""],
  ["corrida_pace", "Corrida · pace em 5, 10, 21 km", ""], ["corrida_prs", "Corrida · consistência e PRs", ""],
];

export function AlunoForm({ acao, inicial = {}, editar = false }: { acao: Acao; inicial?: ValoresAluno; editar?: boolean }) {
  const [estado, enviar, enviando] = useActionState(acao, {} as EstadoAluno);
  const mods = inicial.modalidades ?? [];
  const grafs = inicial.graficos ?? ["consistencia", "peso", "atividade"];
  return (
    <form action={enviar} className="flex flex-col gap-6">
      <Secao titulo="Dados pessoais">
        <F label="Nome completo" name="nome" required defaultValue={inicial.nome} />
        <F label="E-mail (é o login do aluno)" name="email" type="email" required defaultValue={inicial.email} />
        <F label="Data de nascimento" name="nascimento" type="date" defaultValue={inicial.nascimento} ajuda="A idade é calculada automaticamente" />
        <F label="Altura (m ou cm)" name="altura" inputMode="decimal" placeholder="1,68" defaultValue={inicial.altura} />
        <F label="Peso atual (kg)" name="peso" inputMode="decimal" placeholder="66,2" defaultValue={inicial.peso}
          ajuda={editar ? "Se mudar, entra como novo registro no histórico" : "Primeiro registro do histórico"} />
      </Secao>
      <Secao titulo="Modalidades ativas">
        <Check name="modalidades" value="musculacao" label="Musculação" sub="Força, hipertrofia e potência" def={mods.includes("musculacao")} />
        <Check name="modalidades" value="corrida" label="Corrida" sub="Pace, tiros e rodagens" def={mods.includes("corrida")} />
        <Check name="modalidades" value="mobilidade" label="Mobilidade" sub="Prevenção e recuperação" def={mods.includes("mobilidade")} />
      </Secao>
      <Secao titulo="Plano">
        <F label="Nome do plano" name="plano" placeholder="Mensal" defaultValue={inicial.plano} />
        <F label="Valor (R$)" name="valor" inputMode="decimal" placeholder="0,00" defaultValue={inicial.valor} ajuda="Use 0 para plano gratuito" />
        <F label="Vencimento" name="vencimento" type="date" defaultValue={inicial.vencimento} ajuda="Você recebe aviso antes e no vencimento" />
      </Secao>
      <Secao titulo="Lesões e restrições">
        <label className="col-span-full flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-sub">O que o aluno relatou</span>
          <textarea name="lesoes" rows={3} defaultValue={inicial.lesoes}
            className="rounded-lg border border-line bg-bg p-3 text-[15px] outline-none focus:border-lime-ink" />
        </label>
      </Secao>
      <Secao titulo="Gráficos da aba Progresso">
        {GRAFICOS.map(([v, l, s]) => <Check key={v} name="graficos" value={v} label={l} sub={s || undefined} def={grafs.includes(v)} />)}
      </Secao>
      {estado.erro && <p role="alert" className="font-semibold text-urgent">{estado.erro}</p>}
      {estado.ok && <p role="status" className="font-semibold text-lime-ink">{estado.ok}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/admin" className="flex h-12 items-center rounded-full px-5 font-semibold shadow-[inset_0_0_0_1.5px_var(--sub)]">
          {editar ? "Voltar" : "Cancelar"}
        </Link>
        <button disabled={enviando} className="h-12 rounded-full bg-lime px-6 font-semibold text-on-accent disabled:opacity-60">
          {enviando ? "Salvando…" : editar ? "Salvar alterações" : "Criar aluno"}
        </button>
      </div>
    </form>
  );
}
