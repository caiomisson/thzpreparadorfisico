import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { MOD, type Modalidade } from "@/components/ui";
import { ESCALAS, faixaPace, fmtPace, tempo3km, testeVigente, zonasFc, type Estimulo, type Teste, type Zona } from "@/lib/ritmos";
import { hoje } from "@/lib/datas";
import { adicionarTeste, alternarPublicacao, criarBloco, criarCiclo, removerTeste, salvarPerfilCorrida } from "./actions";

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const campo = "h-10 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-lime-ink";
const addDias = (d: string, n: number) => new Date(new Date(d + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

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
  const inicio = blocosVis[0]?.inicio;
  const fim = blocosVis.length ? addDias(blocosVis[blocosVis.length - 1].inicio, blocosVis[blocosVis.length - 1].semanas * 7 - 1) : null;
  const { data: treinos } = inicio && fim
    ? await supabase.from("treinos").select("id,data,modalidade,titulo,km_planejado,execucoes(km_real,concluido_em)").eq("aluno_id", alunoId).gte("data", inicio).lte("data", fim).order("ordem")
    : { data: [] as never[] };
  const vigente = testeVigente((testes as Teste[]) ?? [], hoje());
  const zs = zonasFc((zonas as Zona[]) ?? [], aluno.fc_repouso, aluno.fc_pico);

  // semanas (segunda a domingo) a partir dos blocos
  const semanas: { ini: string; bloco: (typeof blocosVis)[number] }[] = [];
  blocosVis.forEach((b) => { for (let i = 0; i < b.semanas; i++) semanas.push({ ini: addDias(b.inicio, i * 7), bloco: b }); });
  const porDia = new Map<string, NonNullable<typeof treinos>>();
  (treinos ?? []).forEach((t) => porDia.set(t.data, [...(porDia.get(t.data) ?? []), t]));
  let kmAnterior: number | null = null;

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
          {zs.length > 0 && (
            <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
              {zs.map((z) => <div key={z.zona} className="rounded-lg bg-raised p-2"><b>{z.zona}</b><br />{z.min}–{z.max}</div>)}
            </div>
          )}
        </section>

        <section className="flex min-w-[340px] flex-[1.4] flex-col gap-3 rounded-[20px] bg-surface p-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Testes e ritmos</h2>
          {(testes ?? []).map((t) => (
            <div key={t.id} className="flex items-center gap-3 text-sm">
              <span className="w-20 text-sub">{t.data.split("-").reverse().join("/")}</span>
              <b className="flex-1">{(t.distancia_m / 1000).toLocaleString("pt-BR")} km em {fmtPace(Number(t.tempo_seg))} <span className="font-normal text-sub">· equiv. 3 km {fmtPace(tempo3km(t))}</span></b>
              <form action={removerTeste.bind(null, alunoId)}><input type="hidden" name="id" value={t.id} />
                <button aria-label="Remover teste" className="text-sub hover:text-urgent"><Trash2 size={16} aria-hidden /></button></form>
            </div>
          ))}
          <form action={adicionarTeste.bind(null, alunoId)} className="grid grid-cols-4 gap-2">
            <input name="data" type="date" required aria-label="Data do teste" className={campo} />
            <input name="distancia_km" required placeholder="km (3, 5…)" inputMode="decimal" aria-label="Distância em km" className={campo} />
            <input name="tempo" required placeholder="tempo 13:40" aria-label="Tempo" className={campo} />
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Adicionar</button>
          </form>
          {vigente && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line pt-3 text-[13px]">
              {(ests as Estimulo[] ?? []).filter((e) => e.pct_min).map((e) => (
                <div key={e.id} className="flex justify-between"><span className="text-sub">{e.nome}</span><b className="thz-num">{faixaPace(e, vigente)?.texto}</b></div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-[20px] bg-surface p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 font-[family-name:var(--font-display)] text-xl font-bold">{ciclo ? ciclo.titulo : "Blocos avulsos"}</h2>
          {(ciclos ?? []).map((c) => (
            <Link key={c.id} href={`?ciclo=${c.id}`} className={`h-8 rounded-full px-3 text-[13px] font-semibold leading-8 ${c.id === ciclo?.id ? "bg-lime text-on-accent" : "bg-raised"}`}>{c.titulo}</Link>
          ))}
        </div>
        {ciclo && <p className="-mt-2 text-[13px] text-sub">Início {br(ciclo.inicio)}{ciclo.prova_data ? ` · prova ${ciclo.prova_data.split("-").reverse().join("/")}` : ""}{ciclo.metodo_referencia ? ` · ${ciclo.metodo_referencia}` : ""}</p>}

        <div className="flex flex-wrap gap-2">
          {blocosVis.map((b) => (
            <form key={b.id} action={alternarPublicacao.bind(null, alunoId)} className="flex items-center gap-2 rounded-full bg-raised py-1 pl-3 pr-1 text-[13px]">
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="publicar" value={b.publicado ? "0" : "1"} />
              <span><b>{b.fase ?? b.titulo ?? "Bloco"}</b> · {b.semanas} sem · {br(b.inicio)}</span>
              <button className={`h-7 rounded-full px-3 text-xs font-semibold ${b.publicado ? "bg-lime text-on-accent" : "bg-surface text-sub"}`}>{b.publicado ? "Publicado" : "Rascunho · publicar"}</button>
            </form>
          ))}
        </div>

        {semanas.length > 0 && (
          <div className="overflow-x-auto">
            <div className="flex min-w-[980px] flex-col gap-2">
              <div className="grid grid-cols-[120px_repeat(7,minmax(0,1fr))_110px] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-sub">
                <span>Semana</span>{DIAS.map((d) => <span key={d} className="text-center">{d}</span>)}<span className="text-right">Km plan. / real</span>
              </div>
              {semanas.map((s, i) => {
                const dias = Array.from({ length: 7 }, (_, k) => addDias(s.ini, k));
                const ts = dias.flatMap((d) => porDia.get(d) ?? []);
                const plan = ts.reduce((a, t) => a + Number(t.km_planejado ?? 0), 0);
                const real = ts.reduce((a, t) => { const e = Array.isArray(t.execucoes) ? t.execucoes[0] : t.execucoes; return a + Number(e?.km_real ?? 0); }, 0);
                const varPct = kmAnterior ? Math.round((plan / kmAnterior - 1) * 100) : null;
                kmAnterior = plan || kmAnterior;
                return (
                  <div key={s.ini} className="grid grid-cols-[120px_repeat(7,minmax(0,1fr))_110px] gap-2">
                    <div className="pt-1 text-[13px]"><b>Sem. {i + 1}</b><br /><span className="text-sub">{br(s.ini)} · {s.bloco.fase ?? ""}</span></div>
                    {dias.map((d) => (
                      <div key={d} className="flex min-h-[86px] flex-col gap-1 rounded-[12px] bg-bg p-1.5">
                        {(porDia.get(d) ?? []).map((t) => {
                          const e = Array.isArray(t.execucoes) ? t.execucoes[0] : t.execucoes;
                          return (
                            <Link key={t.id} href={`/admin/prescricao/treino/${t.id}`} className={`rounded-lg px-2 py-1.5 text-[11px] leading-4 ${MOD[t.modalidade as Modalidade]?.cls ?? ""}`}>
                              <b className="block uppercase tracking-[0.06em]">{MOD[t.modalidade as Modalidade]?.label}{e?.concluido_em ? " ✓" : ""}</b>
                              <span className="text-ink">{t.modalidade === "descanso" ? "" : t.titulo}</span>
                            </Link>
                          );
                        })}
                        <Link href={`/admin/prescricao/treino/novo?aluno=${alunoId}&data=${d}`} aria-label={`Adicionar treino em ${br(d)}`}
                          className="mt-auto flex h-6 items-center justify-center rounded-lg border border-dashed border-line text-sub hover:bg-raised"><Plus size={14} aria-hidden /></Link>
                      </div>
                    ))}
                    <div className="pt-1 text-right text-[13px]"><b className="thz-num">{plan.toLocaleString("pt-BR")}</b> / {real ? real.toLocaleString("pt-BR") : "—"}
                      {varPct != null && <span className="block text-xs text-sub">{varPct >= 0 ? "+" : ""}{varPct}% vs. sem. ant.</span>}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <details className="rounded-[14px] border border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">Novo bloco (1 a 4 semanas)</summary>
          <form action={criarBloco.bind(null, alunoId)} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2">
            <input type="hidden" name="ciclo_id" value={ciclo?.id ?? ""} />
            <input name="fase" placeholder="Fase (ex.: Potência aeróbica)" aria-label="Fase" className={campo} />
            <input name="inicio" type="date" required aria-label="Início (segunda-feira)" className={campo} />
            <select name="semanas" aria-label="Semanas" className={campo}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} semana{n > 1 ? "s" : ""}</option>)}</select>
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Criar bloco</button>
          </form>
        </details>
        <details className="rounded-[14px] border border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">Novo ciclo (ex.: rumo a uma prova)</summary>
          <form action={criarCiclo.bind(null, alunoId)} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
            <input name="titulo" required placeholder="Título (ex.: Meia Maratona 2027)" aria-label="Título" className={campo} />
            <label className="flex flex-col gap-1 text-xs text-sub">Início<input name="inicio" type="date" required className={campo} /></label>
            <label className="flex flex-col gap-1 text-xs text-sub">Data da prova<input name="prova_data" type="date" className={campo} /></label>
            <input name="prova_km" placeholder="Distância da prova (km)" inputMode="decimal" aria-label="Distância da prova" className={campo} />
            <input name="metodo" placeholder="Método de referência" aria-label="Método de referência" className={campo} />
            <textarea name="orientacoes" rows={3} placeholder="Orientações ao aluno (segurança, calor, progressão…) — uma por linha" aria-label="Orientações" className="col-span-full rounded-lg border border-line bg-bg p-3 text-sm" />
            <button className="h-10 rounded-full bg-lime text-sm font-semibold text-on-accent">Criar ciclo</button>
          </form>
        </details>
      </section>
    </>
  );
}
