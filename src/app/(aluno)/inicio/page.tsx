import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Flag, TriangleExclamationPoint } from "lucide-react";
import { requireAluno } from "@/lib/auth";
import { dataLonga, diasAte, hoje } from "@/lib/datas";
import { Tag, type Modalidade } from "@/components/ui";
import { CheckinForm } from "./checkin-form";

export default async function Inicio() {
  const { supabase, perfil } = await requireAluno();
  const dia = hoje();
  const [{ data: meta }, { data: checkin }, { data: treinos }] = await Promise.all([
    supabase.from("metas").select("titulo,data").eq("aluno_id", perfil.id).eq("ativa", true)
      .gte("data", dia).order("data").limit(1).maybeSingle(),
    supabase.from("checkins").select("*").eq("aluno_id", perfil.id).eq("data", dia).maybeSingle(),
    supabase.from("treinos").select("id,modalidade,titulo,duracao_min,km_planejado,execucoes(progresso,concluido_em)")
      .eq("aluno_id", perfil.id).eq("data", dia).order("ordem"),
  ]);
  const primeiroNome = perfil.nome.split(" ")[0] || "atleta";

  return (
    <>
      <header className="flex items-center gap-3">
        <Image src="/logo-thz.png" alt="THZ - Preparador Físico" width={36} height={36} className="rounded-[9px]" />
        <div className="flex-1">
          <p className="text-[13px] capitalize text-sub">{dataLonga(dia)}</p>
          <p className="font-semibold">Olá, {primeiroNome}</p>
        </div>
      </header>

      {meta && (
        <section className="rounded-[20px] p-5 text-on-accent"
          style={{ background: "linear-gradient(135deg, var(--lime) 0%, var(--lime) 30%, var(--petrol) 100%)" }}>
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em]">
            <Flag size={14} aria-hidden /> Minha meta
          </p>
          <p className="mt-1.5 flex items-end gap-2.5">
            <span className="thz-title text-[64px] leading-[58px]">{diasAte(meta.data) === 0 ? "Hoje" : diasAte(meta.data)}</span>
            {diasAte(meta.data) > 0 && <span className="pb-1.5 font-bold">{diasAte(meta.data) === 1 ? "dia" : "dias"}</span>}
          </p>
          <p className="mt-2 font-bold">{meta.titulo}</p>
          <p className="text-[13px] font-medium capitalize">{dataLonga(meta.data)}</p>
        </section>
      )}

      {!checkin ? (
        <CheckinForm />
      ) : checkin.baixo ? (
        <div className="flex gap-2.5 rounded-[20px] bg-surface p-4">
          <TriangleExclamationPoint size={20} className="shrink-0 text-warning" aria-hidden />
          <p className="text-[13px] leading-[19px]">
            <b>Sugestão leve para hoje:</b> reduza a intensidade e priorize a mobilidade.{" "}
            <span className="text-sub">O treinador foi avisado e vai reavaliar seu treino.</span>
          </p>
        </div>
      ) : (
        <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Check-in de hoje enviado. Bom treino!</p>
      )}

      <div className="flex items-baseline justify-between">
        <h2 className="thz-title text-[22px]">Treinos de hoje</h2>
        <Link href="/treinos" className="text-[13px] font-semibold text-lime-ink">Ver semana</Link>
      </div>
      <div className="-mt-2 flex flex-col gap-3">
        {(treinos ?? []).length === 0 && (
          <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Nenhum treino prescrito para hoje.</p>
        )}
        {(treinos ?? []).map((t) => {
          const ex = Array.isArray(t.execucoes) ? t.execucoes[0] : t.execucoes;
          const pct = ex?.concluido_em ? 100 : Number(ex?.progresso ?? 0);
          return (
            <Link key={t.id} href={`/treinos/${t.id}`}
              className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-3 rounded-[20px] bg-surface p-4">
              <div className="flex min-w-0 flex-col gap-1">
                <Tag mod={t.modalidade as Modalidade} />
                <span className="font-[family-name:var(--font-display)] text-xl font-bold">{t.titulo}</span>
                <span className="text-[13px] text-sub">{[t.km_planejado ? `${Number(t.km_planejado).toLocaleString("pt-BR")} km` : null, t.duracao_min ? `${t.duracao_min} min` : null].filter(Boolean).join(" · ")}</span>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <span className="flex size-9 items-center justify-center rounded-full bg-lime text-on-accent">
                <ChevronRight size={20} aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
