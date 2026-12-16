import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { BotaoConfirmar } from "@/components/admin/confirmar";
import { MOD, type Modalidade } from "@/components/ui";
import { ESCALAS, faixaPace, fmtPace, tempo3km, testeVigente, zonasFc, type Estimulo, type Teste, type Zona } from "@/lib/ritmos";
import { addDias, DIAS_CURTOS, domingoDe, MESES, semanaDoAno } from "@/lib/semanas";
import { hoje } from "@/lib/datas";
import {
  adicionarTeste, alternarPublicacao, criarBloco, criarCiclo, duplicarBloco, editarBloco, editarCiclo,
  excluirBloco, excluirCiclo, removerTeste, salvarPerfilCorrida,
} from "./actions";

const campo = "h-10 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-lime-ink";
const br = (d: string) => d.split("-").reverse().join("/");
const brc = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
const FASE_COR = ["var(--lime)", "var(--cyan)", "var(--petrol)", "var(--sub)", "var(--warning)"];

export default async function PrescricaoAluno({ params, searchParams }: { params: Promise<{ alunoId: string }>; searchParams: Promise<{ ciclo?: string }> }) {
  const { alunoId } = await params;
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const { data: aluno } = await supabase.from("profiles").select("*").eq("id", alunoId).eq("role", "aluno").maybeSingle();
  if (!aluno) notFound();
  const [{ data: testes }, { data: zonas }, { data: ests }, { data: ciclos }, { data: blocos }] = await Promise.all([
    supabase.from("testes_corrida").select("*").eq("aluno_id", alunoId).order("data"),
    supabase.from("zonas_fc").select("*").order("zona"),
    supabase.from("estimulos_corrida").select("*").eq("ativo", true).order("ordem"),
    supabase.from("ciclos").select("*").eq("aluno_id", alunoId).order("inicio", { ascending: false }),
    supabase.from("blocos").select("*").eq("aluno_id", alunoId).order("inicio"),
  ]);
  const ciclo = (ciclos ?? []).find((c) => c.id === sp.ciclo) ?? (ciclos ?? [])[0] ?? null;
  const blocosVis = (blocos ?? []).filter((b) => (ciclo ? b.ciclo_id === ciclo.id : !b.ciclo_id));
  const fimBloco = (b: { inicio: string; semanas: number }) => addDias(b.inicio, b.semanas * 7 - 1);
  const inicioCal = blocosVis.length ? domingoDe(ciclo?.inicio && ciclo.inicio < blocosVis[0].inicio ? ciclo.inicio : blocosVis[0].inicio) : null;
  const fimCal = blocosVis.length ? addDias(domingoDe(fimBloco(blocosVis[blocosVis.length - 1])), 6) : null;
  const { data: treinos } = inicioCal && fimCal
    ? await supabase.from("treinos").select("id,data,modalidade,titulo,km_planejado,bloco_id,execucoes(km_real,concluido_em)")
        .eq("aluno_id", alunoId).gte("data", inicioCal).lte("data", fimCal).order("ordem")
    : { data: [] as never[] };
  const vigente = testeVigente((testes as Teste[]) ?? [], hoje());
  const zs = zonasFc((zonas as Zona[]) ?? [], aluno.fc_repouso, aluno.fc_pico);
  const porDia = new Map<string, NonNullable<typeof treinos>>();
  (treinos ?? []).forEach((t) => porDia.set(t.data, [...(porDia.get(t.data) ?? []), t]));
  const blocoDe = (d: string) => blocosVis.find((b) => d >= b.inicio && d <= fimBloco(b));
  const fases = [...new Set(blocosVis.map((b) => b.fase ?? "Bloco"))];
  const corFase = (f: string | null) => FASE_COR[fases.indexOf(f ?? "Bloco") % FASE_COR.length];

  const semanas: string[] = [];
  if (inicioCal && fimCal) for (let d = inicioCal; d <= fimCal; d = addDias(d, 7)) semanas.push(d);
  const kmReal = (t: NonNullable<typeof treinos>[number]) => { const e = Array.isArray(t.execucoes) ? t.execucoes[0] : t.execucoes; return Number(e?.km_real ?? 0); };
  let kmAnterior: number | null = null;
  const dHoje = hoje();

  return (
    <>
      <AdminTitle>{aluno.nome || aluno.email}</AdminTitle>
      <p className="-mt-3 text-sm text-sub"><Link href="/admin/prescricao" className="underline">Prescrição</Link> · {aluno.lesoes_restricoes ? <span className="font-semibold text-warning">Restrição: {aluno.lesoes_restricoes}</span> : "Sem restrições informadas"}</p>

      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-[300px] flex-1 flex-col gap-3 rounded-[20px] bg-surface p-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Perfil de corrida</h2>
          <form action={salvarPerfilCorrida.bind(null, alunoId)} className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1 text-xs text-sub">Escala de esforço
              <select name="escala" defaultValue={aluno.escala_esforco} className={campo}>
                <option value="pse10">{ESCALAS.pse10.nome}</option><option value="borg20">{ESCALAS.borg20.nome}</option>
              </select></label>
            <label className="flex flex-col gap-1 text-xs text-sub">FC repouso<input name="fc_repouso" defaultValue={aluno.fc_repouso ?? ""} inputMode="numeric" className={campo} /></label>
            <label className="flex flex-col gap-1 text-xs text-sub">FC pico<input name="fc_pico" defaultValue={aluno.fc_pico ?? ""} inputMode="numeric" className={campo} /></label>
            <button className="col-span-3 h-10 rounded-full bg-raised text-sm font-semibold">Salvar perfil</button>
          </form>
          {zs.length > 0 && <div className="grid grid-cols-5 gap-1.5 text-center text-xs">{zs.map((z) => <div key={z.zona} className="rounded-lg bg-raised p-2"><b>{z.zona}</b><br />{z.min}–{z.max}</div>)}</div>}
        </section>
        <section className="flex min-w-[340px] flex-[1.4] flex-col gap-3 rounded-[20px] bg-surface p-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Testes e ritmos</h2>
          {(testes ?? []).map((t) => (
            <div key={t.id} className="flex items-center gap-3 text-sm">
              <span className="w-20 text-sub">{br(t.data)}</span>
              <b className="flex-1">{(t.distancia_m / 1000).toLocaleString("pt-BR")} km em {fmtPace(Number(t.tempo_seg))} <span className="font-normal text-sub">· equiv. 3 km {fmtPace(tempo3km(t))}</span></b>
              <form action={removerTeste.bind(null, alunoId)}><input type="hidden" name="id" value={t.id} />
                <BotaoConfirmar mensagem="Remover este teste? Os paces passam a usar o teste anterior." className="text-sub hover:text-urgent"><Trash2 size={16} aria-label="Remover teste" /></BotaoConfirmar></form>
            </div>
          ))}
          <form action={adicionarTeste.bind(null, alunoId)} className="grid grid-cols-4 gap-2">
            <input name="data" type="date" required aria-label="Data do teste" className={campo} />
            <input name="distancia_km" required placeholder="km (3, 5…)" inputMode="decimal" aria-label="Distância em km" className={campo} />
            <input name="tempo" required placeholder="tempo 13:40" aria-label="Tempo" className={campo} />
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Adicionar</button>
          </form>
          {vigente && <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line pt-3 text-[13px]">
            {(ests as Estimulo[] ?? []).filter((e) => e.pct_min).map((e) => <div key={e.id} className="flex justify-between"><span className="text-sub">{e.nome}</span><b className="thz-num">{faixaPace(e, vigente)?.texto}</b></div>)}
          </div>}
        </section>
      </div>

      {/* ---------- Calendário ---------- */}
      <section className="flex flex-col gap-4 rounded-[20px] bg-surface p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 font-[family-name:var(--font-display)] text-2xl font-bold">{ciclo ? ciclo.titulo : "Blocos avulsos"}</h2>
          {(ciclos ?? []).map((c) => (
            <Link key={c.id} href={`?ciclo=${c.id}`} className={`h-8 rounded-full px-3 text-[13px] font-semibold leading-8 ${c.id === ciclo?.id ? "bg-lime text-on-accent" : "bg-raised"}`}>{c.titulo}</Link>
          ))}
        </div>
        {ciclo && <p className="-mt-2 text-[13px] text-sub">Início {br(ciclo.inicio)}{ciclo.prova_data ? ` · prova ${br(ciclo.prova_data)}` : ""}{ciclo.metodo_referencia ? ` · ${ciclo.metodo_referencia}` : ""}</p>}
        {fases.length > 0 && <div className="flex flex-wrap gap-3 text-xs">{fases.map((f) => <span key={f} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: corFase(f) }} />{f}</span>)}</div>}

        {semanas.length === 0 ? <p className="text-sm text-sub">Crie um bloco para começar a montar o calendário.</p> : (
          <div className="overflow-x-auto">
            <div className="flex min-w-[1040px] flex-col">
              <div className="sticky top-0 z-10 grid grid-cols-[132px_repeat(7,minmax(0,1fr))_104px] gap-1.5 bg-surface pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-sub">
                <span>Semana</span>{DIAS_CURTOS.map((d) => <span key={d} className="text-center">{d}</span>)}<span className="text-right">Km plan. / real</span>
              </div>
              {semanas.map((dom, i) => {
                const dias = Array.from({ length: 7 }, (_, k) => addDias(dom, k));
                const novoMes = i === 0 || dias.some((d) => d.endsWith("-01"));
                const mesRef = i === 0 ? dias[0] : dias.find((d) => d.endsWith("-01"))!;
                const ts = dias.flatMap((d) => porDia.get(d) ?? []);
                const plan = Math.round(ts.reduce((a, t) => a + Number(t.km_planejado ?? 0), 0) * 10) / 10;
                const real = Math.round(ts.reduce((a, t) => a + kmReal(t), 0) * 10) / 10;
                const varPct = kmAnterior && plan ? Math.round((plan / kmAnterior - 1) * 100) : null;
                if (plan) kmAnterior = plan;
                const bSemana = blocoDe(dias[3]) ?? blocoDe(dias[0]) ?? blocoDe(dias[6]);
                return (
                  <div key={dom}>
                    {novoMes && <p className="mb-1.5 mt-3 font-[family-name:var(--font-display)] text-lg font-bold capitalize">{MESES[Number(mesRef.slice(5, 7)) - 1]} {mesRef.slice(0, 4)}</p>}
                    <div className="mb-1.5 grid grid-cols-[132px_repeat(7,minmax(0,1fr))_104px] gap-1.5">
                      <div className="flex gap-2 pt-1">
                        <span className="w-1 rounded-full" style={{ background: bSemana ? corFase(bSemana.fase) : "transparent" }} />
                        <div className="text-[13px] leading-5"><b>Semana {semanaDoAno(dom)} ({i + 1}ª)</b><br /><span className="text-xs text-sub">{bSemana?.fase ?? ""}</span></div>
                      </div>
                      {dias.map((d) => {
                        const b = blocoDe(d);
                        const ehHoje = d === dHoje;
                        return (
                          <div key={d} className={`flex min-h-[96px] flex-col gap-1 rounded-[12px] p-1.5 ${b ? "bg-bg" : "bg-bg/40 opacity-60"} ${ehHoje ? "ring-2 ring-lime-ink" : ""}`}>
                            <span className={`px-1 text-xs font-bold ${ehHoje ? "text-lime-ink" : "text-sub"}`}>{d.endsWith("-01") ? `1 ${MESES[Number(d.slice(5, 7)) - 1].slice(0, 3)}` : Number(d.slice(8))}</span>
                            {(porDia.get(d) ?? []).map((t) => {
                              const ok = (Array.isArray(t.execucoes) ? t.execucoes[0] : t.execucoes)?.concluido_em;
                              return (
                                <Link key={t.id} href={`/admin/prescricao/treino/${t.id}`} className={`rounded-lg px-2 py-1.5 text-[11px] leading-4 hover:outline hover:outline-1 hover:outline-[var(--sub)] ${MOD[t.modalidade as Modalidade]?.cls ?? ""}`}>
                                  <b className="block uppercase tracking-[0.06em]">{MOD[t.modalidade as Modalidade]?.label}{ok ? " ✓" : ""}</b>
                                  {t.modalidade !== "descanso" && <span className="text-ink">{t.titulo}</span>}
                                </Link>
                              );
                            })}
                            {b && <Link href={`/admin/prescricao/treino/novo?aluno=${alunoId}&data=${d}`} aria-label={`Adicionar treino em ${brc(d)}`}
                              className="mt-auto flex h-6 items-center justify-center rounded-lg border border-dashed border-line text-sub hover:bg-raised"><Plus size={14} aria-hidden /></Link>}
                          </div>
                        );
                      })}
                      <div className="pt-1 text-right text-[13px]"><b className="thz-num">{plan.toLocaleString("pt-BR")}</b> / {real ? real.toLocaleString("pt-BR") : "—"}
                        {varPct != null && <span className="block text-xs text-sub">{varPct >= 0 ? "+" : ""}{varPct}%</span>}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ---------- Blocos ---------- */}
      <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Blocos {ciclo ? `de ${ciclo.titulo}` : ""}</h2>
        {blocosVis.map((b) => (
          <div key={b.id} className="flex flex-col gap-3 rounded-[16px] border border-line p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="h-8 w-1.5 rounded-full" style={{ background: corFase(b.fase) }} />
              <div className="flex-1"><p className="font-semibold">{b.fase ?? b.titulo ?? "Bloco"}</p>
                <p className="text-[13px] text-sub">{br(b.inicio)} a {br(fimBloco(b))} · {b.semanas} semana{b.semanas > 1 ? "s" : ""}</p></div>
              <form action={alternarPublicacao.bind(null, alunoId)}>
                <input type="hidden" name="id" value={b.id} /><input type="hidden" name="publicar" value={b.publicado ? "0" : "1"} />
                <button className={`h-9 rounded-full px-4 text-xs font-semibold ${b.publicado ? "bg-lime text-on-accent" : "bg-raised"}`}>{b.publicado ? "Publicado · ocultar" : "Rascunho · publicar"}</button>
              </form>
              <form action={excluirBloco.bind(null, alunoId)}><input type="hidden" name="id" value={b.id} />
                <BotaoConfirmar mensagem="Excluir este bloco? Todos os treinos dele serão apagados." className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)]"><Trash2 size={14} aria-hidden /> Excluir</BotaoConfirmar>
              </form>
            </div>
            <div className="flex flex-wrap gap-3">
              <details className="min-w-[320px] flex-1 rounded-[12px] bg-bg p-3">
                <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold"><Pencil size={14} aria-hidden /> Editar bloco</summary>
                <form action={editarBloco.bind(null, alunoId)} className="mt-3 grid grid-cols-2 gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <input name="fase" defaultValue={b.fase ?? ""} placeholder="Fase" aria-label="Fase" className={`${campo} col-span-2`} />
                  <label className="flex flex-col gap-1 text-xs text-sub">Início<input name="inicio" type="date" defaultValue={b.inicio} className={campo} /></label>
                  <label className="flex flex-col gap-1 text-xs text-sub">Semanas<select name="semanas" defaultValue={b.semanas} className={campo}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
                  <label className="col-span-2 flex items-center gap-2 text-xs"><input type="checkbox" name="mover" value="1" defaultChecked className="size-4 accent-[var(--lime-ink)]" /> Se mudar o início, mover os treinos junto</label>
                  <button className="col-span-2 h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Salvar bloco</button>
                </form>
              </details>
              <details className="min-w-[280px] flex-1 rounded-[12px] bg-bg p-3">
                <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold"><Copy size={14} aria-hidden /> Duplicar bloco</summary>
                <form action={duplicarBloco.bind(null, alunoId)} className="mt-3 flex flex-col gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <label className="flex flex-col gap-1 text-xs text-sub">Novo início<input name="inicio" type="date" required defaultValue={addDias(fimBloco(b), 1)} className={campo} /></label>
                  <p className="text-xs text-sub">Copia todos os treinos para as mesmas posições a partir da nova data. A cópia nasce como rascunho.</p>
                  <button className="h-10 rounded-full bg-raised text-sm font-semibold">Duplicar</button>
                </form>
              </details>
            </div>
          </div>
        ))}
        <details className="rounded-[14px] border border-dashed border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">+ Novo bloco (1 a 4 semanas)</summary>
          <form action={criarBloco.bind(null, alunoId)} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2">
            <input type="hidden" name="ciclo_id" value={ciclo?.id ?? ""} />
            <input name="fase" placeholder="Fase (ex.: Potência aeróbica)" aria-label="Fase" className={campo} />
            <label className="flex flex-col gap-1 text-xs text-sub">Início (domingo)<input name="inicio" type="date" required defaultValue={blocosVis.length ? addDias(fimBloco(blocosVis[blocosVis.length - 1]), 1) : domingoDe(dHoje)} className={campo} /></label>
            <select name="semanas" aria-label="Semanas" className={campo}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} semana{n > 1 ? "s" : ""}</option>)}</select>
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Criar bloco</button>
          </form>
        </details>
      </section>

      {/* ---------- Ciclos ---------- */}
      <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Ciclos</h2>
        {ciclo && (
          <details className="rounded-[14px] border border-line p-4">
            <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold"><Pencil size={14} aria-hidden /> Editar “{ciclo.titulo}”</summary>
            <form action={editarCiclo.bind(null, alunoId)} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
              <input type="hidden" name="id" value={ciclo.id} />
              <input name="titulo" defaultValue={ciclo.titulo} required aria-label="Título" className={campo} />
              <label className="flex flex-col gap-1 text-xs text-sub">Início<input name="inicio" type="date" defaultValue={ciclo.inicio} className={campo} /></label>
              <label className="flex flex-col gap-1 text-xs text-sub">Prova<input name="prova_data" type="date" defaultValue={ciclo.prova_data ?? ""} className={campo} /></label>
              <input name="prova_km" defaultValue={ciclo.prova_distancia_km ?? ""} placeholder="km da prova" aria-label="Distância da prova" className={campo} />
              <input name="metodo" defaultValue={ciclo.metodo_referencia ?? ""} placeholder="Método" aria-label="Método" className={campo} />
              <textarea name="orientacoes" rows={4} defaultValue={ciclo.orientacoes ?? ""} aria-label="Orientações" className="col-span-full rounded-lg border border-line bg-bg p-3 text-sm" />
              <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Salvar ciclo</button>
            </form>
            <form action={excluirCiclo.bind(null, alunoId)} className="mt-3"><input type="hidden" name="id" value={ciclo.id} />
              <BotaoConfirmar mensagem="Excluir o ciclo inteiro? Todos os blocos e treinos dele serão apagados." className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)]"><Trash2 size={14} aria-hidden /> Excluir ciclo</BotaoConfirmar>
            </form>
          </details>
        )}
        <details className="rounded-[14px] border border-dashed border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">+ Novo ciclo (ex.: rumo a uma prova)</summary>
          <form action={criarCiclo.bind(null, alunoId)} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
            <input name="titulo" required placeholder="Título (ex.: Meia Maratona 2027)" aria-label="Título" className={campo} />
            <label className="flex flex-col gap-1 text-xs text-sub">Início<input name="inicio" type="date" required className={campo} /></label>
            <label className="flex flex-col gap-1 text-xs text-sub">Data da prova<input name="prova_data" type="date" className={campo} /></label>
            <input name="prova_km" placeholder="Distância da prova (km)" inputMode="decimal" aria-label="Distância da prova" className={campo} />
            <input name="metodo" placeholder="Método de referência" aria-label="Método de referência" className={campo} />
            <textarea name="orientacoes" rows={3} placeholder="Orientações ao aluno — uma por linha" aria-label="Orientações" className="col-span-full rounded-lg border border-line bg-bg p-3 text-sm" />
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Criar ciclo</button>
          </form>
        </details>
      </section>
    </>
  );
}
