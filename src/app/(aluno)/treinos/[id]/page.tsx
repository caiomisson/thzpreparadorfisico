import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Footprints, HeartPulse, MessageCircle, Rabbit, Repeat, ShieldExclamationPoint, Target } from "lucide-react";
import { requireAluno } from "@/lib/auth";
import { dataLonga } from "@/lib/datas";
import { faixaPace, fmtKm, testeVigente, zonasFc, type Escala, type Estimulo, type Teste, type Zona } from "@/lib/ritmos";
import { fmtMedida, paraItens, type SegDB } from "@/lib/estrutura";
import { Tag, type Modalidade } from "@/components/ui";
import { registrarTreino } from "./actions";
import { RegistroTreino } from "./registro";
import { ExecucaoMusculacao, type ItemMusc } from "./musculacao";
import { TimerMobilidade, type EtapaMob } from "./mobilidade";

export default async function Treino({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await requireAluno();
  const { data: t } = await supabase.from("treinos").select("*, blocos(fase, ciclos(titulo, orientacoes))").eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: segs }, { data: ests }, { data: testes }, { data: zonas }, { data: ex }, { data: fc }, { data: musc }, { data: mob }] = await Promise.all([
    supabase.from("treino_corrida").select("*").eq("treino_id", id).order("ordem"),
    supabase.from("estimulos_corrida").select("id,nome,pct_min,pct_max,fc_preferencial"),
    supabase.from("testes_corrida").select("data,distancia_m,tempo_seg").eq("aluno_id", perfil.id),
    supabase.from("zonas_fc").select("*").order("zona"),
    supabase.from("execucoes").select("*, series_registradas(item_id,serie,reps,carga_kg,concluida)").eq("treino_id", id).maybeSingle(),
    supabase.from("profiles").select("fc_repouso,fc_pico,escala_esforco").eq("id", perfil.id).single(),
    supabase.from("treino_musculacao").select("*, exercicios(nome,grupo_muscular,video_url)").eq("treino_id", id).order("ordem"),
    supabase.from("treino_mobilidade").select("*, exercicios(nome,video_url)").eq("treino_id", id).order("ordem"),
  ]);
  const estMap = new Map(((ests as Estimulo[]) ?? []).map((e) => [e.id, e]));
  const teste = testeVigente((testes as Teste[]) ?? [], t.data);
  const zs = zonasFc((zonas as Zona[]) ?? [], fc?.fc_repouso ?? null, fc?.fc_pico ?? null);
  const zonaTxt = (txt: string | null) => {
    if (!txt) return null;
    const achadas = zs.filter((z) => new RegExp(`\\b${z.zona}\\b`).test(txt));
    return achadas.length ? achadas.map((z) => `${z.zona} ${z.min}–${z.max} bpm`).join(" · ") : null;
  };
  const pace = (e: string | null) => faixaPace(e ? estMap.get(e) : null, teste)?.texto ?? (e && estMap.get(e)?.nome === "Autosselecionado" ? "Livre" : "");
  const bloco = Array.isArray(t.blocos) ? t.blocos[0] : t.blocos;
  const ciclo = bloco ? (Array.isArray(bloco.ciclos) ? bloco.ciclos[0] : bloco.ciclos) : null;
  const itens = paraItens((segs ?? []) as SegDB[]);
  const corrida = t.modalidade === "corrida";
  const um = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? x[0] ?? null : x);

  const itensMusc: ItemMusc[] = (musc ?? []).map((m) => { const e = um(m.exercicios); return {
    id: m.id, nome: e?.nome ?? "Exercício", grupo: e?.grupo_muscular ?? null, video: e?.video_url ?? null, series: m.series ?? 3,
    reps: m.reps, carga: m.carga, descanso_seg: m.descanso_seg, obs: [m.cadencia, m.observacao].filter(Boolean).join(" · ") || null }; });
  const feitas = Object.fromEntries(((ex?.series_registradas ?? []) as { item_id: string; serie: number; reps: number | null; carga_kg: number | null; concluida: boolean }[])
    .map((s) => [`${s.item_id}:${s.serie}`, { reps: s.reps == null ? "" : String(s.reps), carga: s.carga_kg == null ? "" : String(s.carga_kg).replace(".", ","), ok: s.concluida }]));
  const etapasMob: EtapaMob[] = (mob ?? []).map((m) => { const e = um(m.exercicios); return { nome: e?.nome ?? "Exercício", video: e?.video_url ?? null, duracao_seg: m.duracao_seg, lado: m.lado, obs: m.observacao }; });

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href={`/treinos?dia=${t.data}`} aria-label="Voltar" className="flex size-10 items-center justify-center rounded-full bg-surface"><ChevronLeft size={20} aria-hidden /></Link>
        <p className="flex-1 text-[13px] capitalize text-sub">{dataLonga(t.data)}{bloco?.fase ? ` · ${bloco.fase}` : ""}</p>
        {t.modalidade !== "descanso" && <Link href={`/chat?treino=${t.id}`} className="flex h-10 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] font-semibold"><MessageCircle size={16} aria-hidden /> Dúvida</Link>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Tag mod={t.modalidade as Modalidade} />
        <h1 className="font-[family-name:var(--font-display)] text-[28px] font-bold leading-8">{t.titulo}</h1>
        {t.metodo && t.modalidade !== "descanso" && <p className="text-[13px] text-sub">{t.metodo}{t.objetivo ? ` · ${t.objetivo}` : ""}</p>}
        {t.descricao && !corrida && <p className="text-sm">{t.descricao}</p>}
      </div>

      {corrida && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-surface p-4"><p className="thz-overline">Volume</p><p className="thz-num mt-1 text-[28px] leading-8">{t.km_planejado ? fmtKm(Number(t.km_planejado)) : "—"}</p></div>
          <div className="rounded-[20px] bg-surface p-4"><p className="thz-overline">Priorize</p><p className="mt-1 flex items-center gap-1.5 text-sm font-semibold"><Target size={16} className="text-lime-ink" aria-hidden />{t.indicador ?? "—"}</p></div>
        </div>
      )}

      {itens.length > 0 && (
        <section className="flex flex-col gap-2">
          {itens.map((it, i) => it.kind === "simples" ? (
            <div key={i} className="flex items-center gap-3 rounded-[16px] bg-surface p-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{it.nome} · {fmtMedida(it.medida)}</p>
                <p className="text-[13px] text-sub">{estMap.get(it.estimulo_id ?? "")?.nome}{it.descricao && it.descricao !== t.descricao ? ` · ${it.descricao}` : ""}</p>
              </div>
              <p className="thz-num text-base">{pace(it.estimulo_id)}</p>
            </div>
          ) : (
            <div key={i} className="rounded-[20px] bg-surface p-3">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold"><Repeat size={16} className="text-cyan-ink" aria-hidden /> Repetir {it.vezes}×</p>
              <div className="flex gap-2.5">
                <div aria-hidden className="relative w-4 shrink-0">
                  <div className="absolute inset-y-3 left-2 w-2 rounded-l-lg border-y-[3px] border-l-[3px] border-cyan" />
                  <div className="absolute left-0 top-1/2 h-[3px] w-2 -translate-y-1/2 rounded bg-cyan" />
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-center gap-3 rounded-[14px] border-2 border-cyan bg-cyan-soft p-3">
                    <span className="flex size-9 items-center justify-center rounded-full bg-cyan text-on-accent"><Rabbit size={18} aria-hidden /></span>
                    <div className="flex-1"><p className="font-semibold">Tiro · {fmtMedida(it.tiro.medida)}</p><p className="text-[13px] text-sub">{estMap.get(it.tiro.estimulo_id ?? "")?.nome}</p></div>
                    <p className="thz-num text-lg text-cyan-ink">{pace(it.tiro.estimulo_id)}</p>
                  </div>
                  {(it.rec.medida.duracao_seg > 0 || it.rec.medida.distancia_m > 0) && (
                    <div className="flex items-center gap-3 rounded-[14px] bg-raised p-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-surface"><Footprints size={18} aria-hidden /></span>
                      <div className="flex-1"><p className="font-semibold">Recuperação · {fmtMedida(it.rec.medida)}</p>
                        <p className="text-[13px] text-sub">{[estMap.get(it.rec.estimulo_id ?? "")?.nome, !it.aposUltimo && "sem recuperação após o último"].filter(Boolean).join(" · ")}</p></div>
                      <p className="thz-num text-sm text-sub">{pace(it.rec.estimulo_id)}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {corrida && t.fc_preferencial && (
        <div className="flex gap-2.5 rounded-[20px] bg-surface p-4">
          <HeartPulse size={20} className="shrink-0 text-urgent" aria-hidden />
          <div className="text-sm"><b>FC:</b> {t.fc_preferencial}{zonaTxt(t.fc_preferencial) ? <span className="text-sub"> ({zonaTxt(t.fc_preferencial)})</span> : null}</div>
        </div>
      )}
      {corrida && !teste && <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">Os paces aparecem quando o treinador registrar seu teste de corrida.</p>}

      {t.modalidade === "musculacao" && (itensMusc.length ? <ExecucaoMusculacao treinoId={id} itens={itensMusc} feitas={feitas} />
        : <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">O treinador ainda não montou a ficha deste treino.</p>)}
      {t.modalidade === "mobilidade" && <TimerMobilidade treinoId={id} itens={etapasMob} />}

      <RegistroTreino acao={registrarTreino.bind(null, id)} escala={(fc?.escala_esforco ?? "pse10") as Escala}
        corrida={corrida} comEsforco={t.modalidade !== "descanso"} inicial={ex?.concluido_em ? ex : null} />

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
