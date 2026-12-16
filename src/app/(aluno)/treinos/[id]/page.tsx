import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, HeartPulse, ShieldExclamationPoint, Target } from "lucide-react";
import { requireAluno } from "@/lib/auth";
import { dataLonga } from "@/lib/datas";
import { faixaPace, fmtDist, fmtKm, kmSegmentos, testeVigente, zonasFc, type Escala, type Estimulo, type Segmento, type Teste, type Zona } from "@/lib/ritmos";
import { EmBreve, Tag, type Modalidade } from "@/components/ui";
import { registrarTreino } from "./actions";
import { RegistroTreino } from "./registro";

export default async function Treino({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await requireAluno();
  const { data: t } = await supabase.from("treinos").select("*, blocos(fase, ciclos(titulo, orientacoes))").eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: segs }, { data: ests }, { data: testes }, { data: zonas }, { data: ex }, { data: fc }] = await Promise.all([
    supabase.from("treino_corrida").select("*").eq("treino_id", id).order("ordem"),
    supabase.from("estimulos_corrida").select("id,nome,pct_min,pct_max,fc_preferencial"),
    supabase.from("testes_corrida").select("data,distancia_m,tempo_seg").eq("aluno_id", perfil.id),
    supabase.from("zonas_fc").select("*").order("zona"),
    supabase.from("execucoes").select("*").eq("treino_id", id).maybeSingle(),
    supabase.from("profiles").select("fc_repouso,fc_pico,escala_esforco").eq("id", perfil.id).single(),
  ]);
  const estMap = new Map((ests as Estimulo[] ?? []).map((e) => [e.id, e]));
  const teste = testeVigente((testes as Teste[]) ?? [], t.data);
  const zs = zonasFc((zonas as Zona[]) ?? [], fc?.fc_repouso ?? null, fc?.fc_pico ?? null);
  const zonaTxt = (txt: string | null) => {
    if (!txt) return null;
    const achadas = zs.filter((z) => new RegExp(`\\b${z.zona}\\b`).test(txt));
    return achadas.length ? achadas.map((z) => `${z.zona} ${z.min}–${z.max} bpm`).join(" · ") : null;
  };
  const bloco = Array.isArray(t.blocos) ? t.blocos[0] : t.blocos;
  const ciclo = bloco ? (Array.isArray(bloco.ciclos) ? bloco.ciclos[0] : bloco.ciclos) : null;
  const lista = (segs as Segmento[]) ?? [];
  const km = t.km_planejado ?? (lista.length ? kmSegmentos(lista) : null);
  const corrida = t.modalidade === "corrida";

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href={`/treinos?dia=${t.data}`} aria-label="Voltar" className="flex size-10 items-center justify-center rounded-full bg-surface"><ChevronLeft size={20} aria-hidden /></Link>
        <p className="flex-1 text-[13px] capitalize text-sub">{dataLonga(t.data)}{bloco?.fase ? ` · ${bloco.fase}` : ""}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Tag mod={t.modalidade as Modalidade} />
        <h1 className="font-[family-name:var(--font-display)] text-[28px] font-bold leading-8">{t.titulo}</h1>
        {t.metodo && t.modalidade !== "descanso" && <p className="text-[13px] text-sub">{t.metodo}{t.objetivo ? ` · ${t.objetivo}` : ""}</p>}
      </div>

      {corrida && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-surface p-4"><p className="thz-overline">Volume</p><p className="thz-num mt-1 text-[28px] leading-8">{km ? fmtKm(Number(km)) : "—"}</p></div>
          <div className="rounded-[20px] bg-surface p-4"><p className="thz-overline">Priorize</p><p className="mt-1 flex items-center gap-1.5 text-sm font-semibold"><Target size={16} className="text-lime-ink" aria-hidden />{t.indicador ?? "—"}</p></div>
        </div>
      )}

      {lista.length > 0 && (
        <section className="flex flex-col gap-1 rounded-[20px] bg-surface p-2">
          {lista.map((s, i) => {
            const e = s.estimulo_id ? estMap.get(s.estimulo_id) : undefined;
            const pace = faixaPace(e, teste);
            const destaque = s.tipo === "estimulo";
            const rep = (s.repeticoes ?? 1) > 1 ? `${s.repeticoes} × ${fmtDist(s.distancia_m ?? 0)}` : fmtDist(s.distancia_m ?? 0);
            return (
              <div key={s.id ?? i} className={`flex items-center gap-3 rounded-[14px] p-3 ${destaque ? "bg-cyan-soft" : ""}`}>
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${destaque ? "bg-cyan text-on-accent" : "bg-raised text-sub"}`}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.nome} · {rep}</p>
                  <p className="text-[13px] text-sub">{e?.nome}{s.descricao && s.descricao !== t.descricao ? ` · ${s.descricao}` : ""}</p>
                </div>
                <div className="text-right">
                  <p className={`thz-num text-base ${destaque ? "text-cyan-ink" : ""}`}>{pace ? pace.texto : e?.nome === "Autosselecionado" ? "Livre" : "—"}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {corrida && t.fc_preferencial && (
        <div className="flex gap-2.5 rounded-[20px] bg-surface p-4">
          <HeartPulse size={20} className="shrink-0 text-urgent" aria-hidden />
          <div className="text-sm"><b>FC:</b> {t.fc_preferencial}{zonaTxt(t.fc_preferencial) ? <span className="text-sub"> ({zonaTxt(t.fc_preferencial)})</span> : null}</div>
        </div>
      )}
      {corrida && !teste && <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Os paces aparecem quando o treinador registrar seu teste de corrida.</p>}

      {t.modalidade === "musculacao" || t.modalidade === "mobilidade" ? (
        <EmBreve etapa="Etapa 4">Execução guiada de {t.modalidade === "musculacao" ? "musculação (cargas e cronômetro)" : "mobilidade (timer guiado)"}.</EmBreve>
      ) : (
        <RegistroTreino acao={registrarTreino.bind(null, id)} escala={(fc?.escala_esforco ?? "pse10") as Escala} corrida={corrida} inicial={ex} />
      )}

      {ciclo?.orientacoes && (
        <details className="rounded-[20px] bg-surface p-4">
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><ShieldExclamationPoint size={18} className="text-warning" aria-hidden /> Orientações do treinador · {ciclo.titulo}</summary>
          <ul className="mt-3 flex flex-col gap-2 text-[13px] leading-5">
            {ciclo.orientacoes.split("\n").filter(Boolean).map((l: string, i: number) => {
              const [k, ...r] = l.split(":");
              return <li key={i}>{r.length ? <><b>{k}:</b>{r.join(":")}</> : l}</li>;
            })}
          </ul>
        </details>
      )}
    </>
  );
}
