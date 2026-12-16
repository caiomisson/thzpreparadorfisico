"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Footprints, Minus, Plus, Rabbit, Repeat, Trash2 } from "lucide-react";
import { faixaPace, type Estimulo, type Teste } from "@/lib/ritmos";
import { fmtTempo, kmPlanejado, paraSegmentos, type Item, type ItemGrupo, type ItemSimples, type Medida } from "@/lib/estrutura";
import type { EstadoTreino } from "./actions";

export type Exercicio = { id: string; nome: string; modalidade: string; grupo_muscular: string | null };
export type LinhaMusc = { exercicio_id: string | null; series: number; reps: string; carga: string; descanso_seg: number; cadencia: string; observacao: string };
export type LinhaMob = { exercicio_id: string | null; duracao_seg: number; lado: string; observacao: string };
export type ValoresTreino = {
  data: string; modalidade: string; titulo: string; descricao: string; metodo: string; objetivo: string;
  fc_preferencial: string; indicador: string; duracao_min: string; itens: Item[]; musc: LinhaMusc[]; mob: LinhaMob[];
};

const campo = "h-10 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-lime-ink";
const TIPOS_SIMPLES: Record<string, string> = { aquecimento: "Aquecimento", continuo: "Contínuo", desaquecimento: "Desaquecimento", estimulo: "Estímulo", pausa: "Pausa" };

function lerTempo(v: string) {
  const p = v.split(":").map((x) => Number(x.replace(",", ".")));
  if (p.some((x) => !Number.isFinite(x))) return 0;
  return p.length === 1 ? p[0] * 60 : p.reduce((a, b) => a * 60 + b, 0);
}

function MedidaInput({ m, onChange, rotulo }: { m: Medida; onChange: (m: Medida) => void; rotulo: string }) {
  const [txt, setTxt] = useState(m.modo === "tempo" ? fmtTempo(m.duracao_seg).replace(" min", ":00") : String(m.distancia_m || ""));
  const trocar = (modo: Medida["modo"]) => {
    setTxt(modo === "tempo" ? (m.duracao_seg ? fmtTempo(m.duracao_seg).replace(" min", ":00") : "") : String(m.distancia_m || ""));
    onChange({ ...m, modo });
  };
  return (
    <div className="flex items-center gap-1.5">
      <div role="radiogroup" aria-label={`${rotulo}: medir por`} className="flex rounded-full bg-raised p-0.5 text-xs font-semibold">
        {(["dist", "tempo"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={m.modo === k} onClick={() => trocar(k)}
            className={`h-8 rounded-full px-3 ${m.modo === k ? "bg-surface shadow-sm" : "text-sub"}`}>{k === "dist" ? "Distância" : "Tempo"}</button>
        ))}
      </div>
      <label className="flex items-center gap-1">
        <span className="sr-only">{rotulo}</span>
        <input value={txt} inputMode={m.modo === "dist" ? "numeric" : "text"} placeholder={m.modo === "dist" ? "400" : "1:30"}
          onChange={(e) => {
            setTxt(e.target.value);
            onChange(m.modo === "dist" ? { ...m, distancia_m: Number(e.target.value.replace(/\D/g, "")) || 0 } : { ...m, duracao_seg: lerTempo(e.target.value) });
          }}
          className={`${campo} w-[84px] text-center font-semibold`} />
        <span className="text-xs text-sub">{m.modo === "dist" ? "m" : "min:s"}</span>
      </label>
    </div>
  );
}

function SelEstimulo({ valor, onChange, estimulos, rotulo }: { valor: string | null; onChange: (v: string | null) => void; estimulos: Estimulo[]; rotulo: string }) {
  return (
    <select value={valor ?? ""} onChange={(e) => onChange(e.target.value || null)} aria-label={rotulo} className={`${campo} min-w-[170px]`}>
      <option value="">Intensidade…</option>
      {estimulos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
    </select>
  );
}

function Mover({ i, total, mover, remover }: { i: number; total: number; mover: (i: number, d: number) => void; remover: () => void }) {
  return (
    <span className="flex gap-0.5">
      <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir" className="rounded p-1.5 text-sub disabled:opacity-30"><ArrowUp size={16} aria-hidden /></button>
      <button type="button" disabled={i === total - 1} onClick={() => mover(i, 1)} aria-label="Descer" className="rounded p-1.5 text-sub disabled:opacity-30"><ArrowDown size={16} aria-hidden /></button>
      <button type="button" onClick={remover} aria-label="Remover" className="rounded p-1.5 text-sub hover:text-urgent"><Trash2 size={16} aria-hidden /></button>
    </span>
  );
}

export function EditorTreino({ acao, inicial, estimulos, exercicios, teste, excluir, voltar }: {
  acao: (e: EstadoTreino, f: FormData) => Promise<EstadoTreino>; inicial: ValoresTreino; estimulos: Estimulo[];
  exercicios: Exercicio[]; teste: Teste | null; excluir?: () => Promise<void>; voltar: string;
}) {
  const [estado, enviar, salvando] = useActionState(acao, {} as EstadoTreino);
  const [mod, setMod] = useState(inicial.modalidade);
  const [itens, setItens] = useState<Item[]>(inicial.itens);
  const [musc, setMusc] = useState<LinhaMusc[]>(inicial.musc);
  const [mob, setMob] = useState<LinhaMob[]>(inicial.mob);
  const id = (n: string) => estimulos.find((e) => e.nome.startsWith(n))?.id ?? null;
  const estMap = useMemo(() => new Map(estimulos.map((e) => [e.id, e])), [estimulos]);
  const segs = useMemo(() => paraSegmentos(itens), [itens]);
  const { km, estimado } = useMemo(() => kmPlanejado(segs, estMap, teste), [segs, estMap, teste]);
  const temGrupo = itens.some((x) => x.kind === "grupo");
  const pace = (e: string | null) => faixaPace(e ? estMap.get(e) : null, teste)?.texto ?? (e && estMap.get(e)?.nome === "Autosselecionado" ? "Livre" : "");

  const setItem = (i: number, p: Partial<ItemSimples> | Partial<ItemGrupo>) => setItens(itens.map((x, k) => (k === i ? ({ ...x, ...p } as Item) : x)));
  const mover = <T,>(arr: T[], set: (a: T[]) => void) => (i: number, d: number) => { const n = [...arr]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); set(n); };
  const novoGrupo = (): ItemGrupo => ({ kind: "grupo", vezes: 5, aposUltimo: false,
    tiro: { estimulo_id: id("Intervalado curto"), medida: { modo: "dist", distancia_m: 400, duracao_seg: 0 }, descricao: null },
    rec: { estimulo_id: id("Trote"), medida: { modo: "tempo", distancia_m: 0, duracao_seg: 90 } } });
  const simples = (tipo: string, nome: string, metros: number): ItemSimples => ({ kind: "simples", tipo, nome, estimulo_id: id("Leve"), medida: { modo: "dist", distancia_m: metros, duracao_seg: 0 }, descricao: null });
  const modoIntervalado = () => { if (!temGrupo) setItens([simples("aquecimento", "Aquecimento", 1500), novoGrupo(), simples("desaquecimento", "Desaquecimento", 1500)]); };
  const modoContinuo = () => { if (temGrupo || itens.length === 0) setItens([simples("continuo", "Contínuo", 5000)]); };
  const exs = (m: string) => exercicios.filter((e) => e.modalidade === m);

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="itens" value={JSON.stringify(itens)} />
      <input type="hidden" name="musc" value={JSON.stringify(musc)} />
      <input type="hidden" name="mob" value={JSON.stringify(mob)} />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 rounded-[20px] bg-surface p-5">
        <label className="flex flex-col gap-1 text-xs text-sub">Data<input name="data" type="date" required defaultValue={inicial.data} className={campo} /></label>
        <label className="flex flex-col gap-1 text-xs text-sub">Tipo
          <select name="modalidade" value={mod} onChange={(e) => setMod(e.target.value)} className={campo}>
            <option value="corrida">Corrida</option><option value="musculacao">Musculação</option><option value="mobilidade">Mobilidade</option>
            <option value="leve">Leve</option><option value="descanso">Descanso</option>
          </select></label>
        <label className="flex flex-col gap-1 text-xs text-sub">Título<input name="titulo" defaultValue={inicial.titulo} placeholder={mod === "corrida" ? "Ex.: Intervalado 5 × 400 m" : "Ex.: Inferiores · Força"} className={campo} /></label>
        {mod !== "descanso" && <>
          <label className="flex flex-col gap-1 text-xs text-sub">Método<input name="metodo" defaultValue={inicial.metodo} placeholder={mod === "corrida" ? "Fracionado intervalado intensivo" : "Ex.: Hipertrofia"} className={campo} /></label>
          <label className="flex flex-col gap-1 text-xs text-sub">Objetivo<input name="objetivo" defaultValue={inicial.objetivo} className={campo} /></label>
          {mod === "corrida" ? <>
            <label className="flex flex-col gap-1 text-xs text-sub">FC preferencial<input name="fc_preferencial" defaultValue={inicial.fc_preferencial} placeholder="Z2 indicativa" className={campo} /></label>
            <label className="flex flex-col gap-1 text-xs text-sub">Indicador prioritário<input name="indicador" defaultValue={inicial.indicador} placeholder="Pace / FC + pace" className={campo} /></label>
          </> : <label className="flex flex-col gap-1 text-xs text-sub">Duração (min)<input name="duracao_min" inputMode="numeric" defaultValue={inicial.duracao_min} className={campo} /></label>}
          <label className="col-span-full flex flex-col gap-1 text-xs text-sub">Descrição para o aluno<textarea name="descricao" rows={2} defaultValue={inicial.descricao} className="rounded-lg border border-line bg-bg p-3 text-sm" /></label>
        </>}
      </section>

      {mod === "corrida" && (
        <section className="flex flex-col gap-4 rounded-[20px] bg-surface p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 font-[family-name:var(--font-display)] text-xl font-bold">
              Estrutura · <span className="text-cyan-ink">{estimado ? "~" : ""}{km.toLocaleString("pt-BR")} km</span>
            </h2>
            <div role="radiogroup" aria-label="Modo" className="flex rounded-full bg-raised p-1 text-sm font-semibold">
              <button type="button" role="radio" aria-checked={temGrupo} onClick={modoIntervalado} className={`h-9 rounded-full px-4 ${temGrupo ? "bg-cyan text-on-accent" : "text-sub"}`}>Intervalado</button>
              <button type="button" role="radio" aria-checked={!temGrupo} onClick={modoContinuo} className={`h-9 rounded-full px-4 ${!temGrupo ? "bg-cyan text-on-accent" : "text-sub"}`}>Contínuo</button>
            </div>
          </div>
          {!teste && <p className="text-xs text-warning">Sem teste de corrida: os paces aparecem depois que você registrar um teste no perfil do aluno.</p>}
          {estimado && <p className="-mt-2 text-xs text-sub">~ trechos por tempo entram no total pelo pace médio da intensidade.</p>}

          <div className="flex flex-col gap-3">
            {itens.map((it, i) => it.kind === "simples" ? (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-[16px] border border-line p-3">
                <select value={it.tipo} onChange={(e) => setItem(i, { tipo: e.target.value, nome: TIPOS_SIMPLES[e.target.value] })} aria-label="Trecho" className={campo}>
                  {Object.entries(TIPOS_SIMPLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <input value={it.nome} onChange={(e) => setItem(i, { nome: e.target.value })} aria-label="Nome do trecho" className={`${campo} w-36`} />
                <SelEstimulo valor={it.estimulo_id} onChange={(v) => setItem(i, { estimulo_id: v })} estimulos={estimulos} rotulo="Intensidade do trecho" />
                <MedidaInput m={it.medida} onChange={(m) => setItem(i, { medida: m })} rotulo="Medida do trecho" />
                <span className="thz-num min-w-[110px] text-sm text-cyan-ink">{pace(it.estimulo_id)}</span>
                <span className="ml-auto"><Mover i={i} total={itens.length} mover={mover(itens, setItens)} remover={() => setItens(itens.filter((_, k) => k !== i))} /></span>
              </div>
            ) : (
              <div key={i} className="rounded-[20px] bg-raised p-3">
                <div className="mb-3 flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-2 text-sm font-bold"><Repeat size={18} className="text-cyan-ink" aria-hidden /> Repetir</span>
                  <div className="flex items-center rounded-full bg-surface p-1">
                    <button type="button" aria-label="Menos uma repetição" onClick={() => setItem(i, { vezes: Math.max(1, it.vezes - 1) })} className="flex size-9 items-center justify-center rounded-full hover:bg-raised"><Minus size={16} aria-hidden /></button>
                    <span className="thz-num w-12 text-center text-xl">{it.vezes}×</span>
                    <button type="button" aria-label="Mais uma repetição" onClick={() => setItem(i, { vezes: it.vezes + 1 })} className="flex size-9 items-center justify-center rounded-full hover:bg-raised"><Plus size={16} aria-hidden /></button>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-sub">
                    <input type="checkbox" checked={it.aposUltimo} onChange={(e) => setItem(i, { aposUltimo: e.target.checked })} className="size-4 accent-[var(--lime-ink)]" />
                    Recuperação também após o último
                  </label>
                  <span className="ml-auto"><Mover i={i} total={itens.length} mover={mover(itens, setItens)} remover={() => setItens(itens.filter((_, k) => k !== i))} /></span>
                </div>
                <div className="flex gap-3">
                  {/* chave "{" ligando tiro e recuperação */}
                  <div aria-hidden className="relative w-5 shrink-0">
                    <div className="absolute inset-y-3 left-2.5 w-2.5 rounded-l-xl border-y-[3px] border-l-[3px] border-cyan" />
                    <div className="absolute left-0 top-1/2 h-[3px] w-2.5 -translate-y-1/2 rounded bg-cyan" />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2 rounded-[16px] border-2 border-cyan bg-cyan-soft p-3">
                      <span className="flex items-center gap-2 text-sm font-bold text-cyan-ink"><span className="flex size-9 items-center justify-center rounded-full bg-cyan text-on-accent"><Rabbit size={18} aria-hidden /></span> Tiro</span>
                      <MedidaInput m={it.tiro.medida} onChange={(m) => setItem(i, { tiro: { ...it.tiro, medida: m } })} rotulo="Medida do tiro" />
                      <SelEstimulo valor={it.tiro.estimulo_id} onChange={(v) => setItem(i, { tiro: { ...it.tiro, estimulo_id: v } })} estimulos={estimulos} rotulo="Ritmo do tiro" />
                      <span className="thz-num text-base font-bold text-cyan-ink">{pace(it.tiro.estimulo_id)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 rounded-[16px] bg-surface p-3">
                      <span className="flex items-center gap-2 text-sm font-semibold text-sub"><span className="flex size-9 items-center justify-center rounded-full bg-raised"><Footprints size={18} aria-hidden /></span> Recuperação</span>
                      <MedidaInput m={it.rec.medida} onChange={(m) => setItem(i, { rec: { ...it.rec, medida: m } })} rotulo="Medida da recuperação" />
                      <SelEstimulo valor={it.rec.estimulo_id} onChange={(v) => setItem(i, { rec: { ...it.rec, estimulo_id: v } })} estimulos={estimulos} rotulo="Ritmo da recuperação" />
                      <span className="thz-num text-sm text-sub">{pace(it.rec.estimulo_id)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {temGrupo && <button type="button" onClick={() => { const iDes = itens.findIndex((x) => x.kind === "simples" && x.tipo === "desaquecimento"); const n = [...itens]; n.splice(iDes >= 0 ? iDes : n.length, 0, novoGrupo()); setItens(n); }}
              className="flex h-11 items-center gap-2 rounded-full bg-cyan px-5 text-sm font-semibold text-on-accent"><Plus size={16} aria-hidden /> Adicionar intervalo</button>}
            <button type="button" onClick={() => setItens([...itens, simples("continuo", "Trecho", 1000)])}
              className="flex h-11 items-center gap-2 rounded-full bg-raised px-5 text-sm font-semibold"><Plus size={16} aria-hidden /> Adicionar trecho</button>
          </div>
        </section>
      )}

      {mod === "musculacao" && (
        <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Ficha de musculação</h2>
          {exs("musculacao").length === 0 && <p className="text-sm text-warning">Cadastre exercícios em <Link href="/admin/exercicios" className="underline">Exercícios/Vídeos</Link> para montar a ficha.</p>}
          <div className="overflow-x-auto"><div className="flex min-w-[860px] flex-col gap-2">
            <div className="grid grid-cols-[1.6fr_70px_90px_110px_100px_1fr_100px] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-sub">
              <span>Exercício</span><span>Séries</span><span>Reps</span><span>Carga</span><span>Descanso (s)</span><span>Obs. / cadência</span><span></span></div>
            {musc.map((l, i) => {
              const s = (p: Partial<LinhaMusc>) => setMusc(musc.map((x, k) => (k === i ? { ...x, ...p } : x)));
              return (
                <div key={i} className="grid grid-cols-[1.6fr_70px_90px_110px_100px_1fr_100px] items-center gap-2">
                  <select value={l.exercicio_id ?? ""} onChange={(e) => s({ exercicio_id: e.target.value || null })} aria-label="Exercício" className={campo}>
                    <option value="">Escolha…</option>{exs("musculacao").map((e) => <option key={e.id} value={e.id}>{e.nome}{e.grupo_muscular ? ` · ${e.grupo_muscular}` : ""}</option>)}
                  </select>
                  <input type="number" min={1} value={l.series} onChange={(e) => s({ series: Number(e.target.value) })} aria-label="Séries" className={campo} />
                  <input value={l.reps} onChange={(e) => s({ reps: e.target.value })} placeholder="8–10" aria-label="Repetições" className={campo} />
                  <input value={l.carga} onChange={(e) => s({ carga: e.target.value })} placeholder="40 kg" aria-label="Carga sugerida" className={campo} />
                  <input type="number" min={0} step={15} value={l.descanso_seg} onChange={(e) => s({ descanso_seg: Number(e.target.value) })} aria-label="Descanso em segundos" className={campo} />
                  <input value={l.observacao} onChange={(e) => s({ observacao: e.target.value })} placeholder="3-0-1, pegada fechada…" aria-label="Observação" className={campo} />
                  <Mover i={i} total={musc.length} mover={mover(musc, setMusc)} remover={() => setMusc(musc.filter((_, k) => k !== i))} />
                </div>
              );
            })}
          </div></div>
          <button type="button" onClick={() => setMusc([...musc, { exercicio_id: null, series: 3, reps: "10", carga: "", descanso_seg: 90, cadencia: "", observacao: "" }])}
            className="flex h-11 w-fit items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-on-accent"><Plus size={16} aria-hidden /> Adicionar exercício</button>
        </section>
      )}

      {mod === "mobilidade" && (
        <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Rotina de mobilidade · {fmtTempo(mob.reduce((a, l) => a + l.duracao_seg, 0))}</h2>
          {exs("mobilidade").length === 0 && <p className="text-sm text-warning">Cadastre exercícios de mobilidade em <Link href="/admin/exercicios" className="underline">Exercícios/Vídeos</Link>.</p>}
          {mob.map((l, i) => {
            const s = (p: Partial<LinhaMob>) => setMob(mob.map((x, k) => (k === i ? { ...x, ...p } : x)));
            return (
              <div key={i} className="grid grid-cols-[1.6fr_110px_130px_1fr_100px] items-center gap-2">
                <select value={l.exercicio_id ?? ""} onChange={(e) => s({ exercicio_id: e.target.value || null })} aria-label="Exercício" className={campo}>
                  <option value="">Escolha…</option>{exs("mobilidade").map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                </select>
                <input type="number" min={5} step={5} value={l.duracao_seg} onChange={(e) => s({ duracao_seg: Number(e.target.value) })} aria-label="Duração em segundos" className={campo} />
                <select value={l.lado} onChange={(e) => s({ lado: e.target.value })} aria-label="Lado" className={campo}>
                  <option value="">Sem lado</option><option value="Direito">Direito</option><option value="Esquerdo">Esquerdo</option><option value="Cada lado">Cada lado</option>
                </select>
                <input value={l.observacao} onChange={(e) => s({ observacao: e.target.value })} placeholder="Respire devagar…" aria-label="Observação" className={campo} />
                <Mover i={i} total={mob.length} mover={mover(mob, setMob)} remover={() => setMob(mob.filter((_, k) => k !== i))} />
              </div>
            );
          })}
          <button type="button" onClick={() => setMob([...mob, { exercicio_id: null, duracao_seg: 40, lado: "", observacao: "" }])}
            className="flex h-11 w-fit items-center gap-2 rounded-full bg-raised px-5 text-sm font-semibold"><Plus size={16} aria-hidden /> Adicionar exercício</button>
          <p className="text-xs text-sub">“Cada lado” vira duas etapas no timer do aluno (direito e esquerdo).</p>
        </section>
      )}

      {estado.erro && <p role="alert" className="font-semibold text-urgent">{estado.erro}</p>}
      <div className="flex flex-wrap items-center gap-3">
        {excluir && <button type="button" formAction={excluir} onClick={(ev) => { if (!confirm("Excluir este treino?")) ev.preventDefault(); }}
          className="flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)]"><Trash2 size={16} aria-hidden /> Excluir</button>}
        <span className="flex-1" />
        <Link href={voltar} className="flex h-11 items-center rounded-full px-5 font-semibold shadow-[inset_0_0_0_1.5px_var(--sub)]">Voltar</Link>
        <button disabled={salvando} className="h-11 rounded-full bg-lime px-6 font-semibold text-on-accent disabled:opacity-60">{salvando ? "Salvando…" : "Salvar treino"}</button>
      </div>
    </form>
  );
}
