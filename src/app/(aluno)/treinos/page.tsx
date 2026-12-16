import Link from "next/link";
import { requireAluno } from "@/lib/auth";
import { hoje, semanaDe } from "@/lib/datas";
import { Tag, type Modalidade, PageTitle } from "@/components/ui";

const DIAS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
const COR: Record<string, string> = { musculacao: "var(--lime-ink)", corrida: "var(--cyan)", mobilidade: "var(--ink)" };

export default async function Treinos({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const { supabase, perfil } = await requireAluno();
  const sp = await searchParams;
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? "") ? sp.dia! : hoje();
  const semana = semanaDe(dia);
  const { data: treinos } = await supabase.from("treinos")
    .select("id,data,modalidade,titulo,duracao_min,ordem,km_planejado,metodo")
    .eq("aluno_id", perfil.id).gte("data", semana[0]).lte("data", semana[6]).order("ordem");
  const doDia = (treinos ?? []).filter((t) => t.data === dia);

  return (
    <>
      <PageTitle>Treinos</PageTitle>
      <nav aria-label="Dias da semana" className="grid grid-cols-7 gap-1.5">
        {semana.map((d, i) => {
          const ativo = d === dia;
          const mods = (treinos ?? []).filter((t) => t.data === d).map((t) => t.modalidade);
          return (
            <Link key={d} href={`/treinos?dia=${d}`} aria-current={ativo ? "date" : undefined}
              className={`flex flex-col items-center gap-1 rounded-[14px] py-2 text-[11px] font-semibold ${
                ativo ? "bg-lime text-on-accent" : "bg-surface text-sub"}`}>
              <span>{DIAS[i]}</span>
              <span className={`thz-num text-xl leading-5 ${ativo ? "" : "text-ink"}`}>{Number(d.slice(8))}</span>
              <span className="flex h-1.5 gap-[3px]">
                {mods.filter((m) => COR[m]).map((m, k) => (
                  <span key={k} className="size-1.5 rounded-full" style={{ background: ativo ? "var(--on-accent)" : COR[m] }} />
                ))}
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col gap-3">
        {doDia.length === 0 && <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Nada prescrito para este dia.</p>}
        {doDia.map((t) => (
          <Link key={t.id} href={`/treinos/${t.id}`} className="flex flex-col gap-1 rounded-[20px] bg-surface p-4">
            <Tag mod={t.modalidade as Modalidade} />
            <span className="font-[family-name:var(--font-display)] text-xl font-bold">{t.titulo}</span>
            <span className="text-[13px] text-sub">{[t.km_planejado ? `${Number(t.km_planejado).toLocaleString("pt-BR")} km` : null, t.duracao_min ? `${t.duracao_min} min` : null, t.modalidade !== "descanso" ? t.metodo : null].filter(Boolean).join(" · ")}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
