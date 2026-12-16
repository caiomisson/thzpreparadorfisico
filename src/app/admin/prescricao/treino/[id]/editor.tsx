"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { faixaPace, fmtKm, kmSegmentos, TIPO_SEG, type Estimulo, type Teste } from "@/lib/ritmos";
import type { EstadoTreino } from "./actions";

type Seg = { tipo: string; nome: string; estimulo_id: string | null; repeticoes: number; distancia_m: number; descricao: string | null };
export type ValoresTreino = {
  data: string; modalidade: string; titulo: string; descricao: string; metodo: string; objetivo: string;
  fc_preferencial: string; indicador: string; duracao_min: string; segs: Seg[];
};
const campo = "h-10 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-lime-ink";
const MODELOS: Record<string, Seg[]> = {
  intervalado: [
    { tipo: "aquecimento", nome: "Aquecimento", estimulo_id: null, repeticoes: 1, distancia_m: 1500, descricao: null },
    { tipo: "estimulo", nome: "Estímulos", estimulo_id: null, repeticoes: 5, distancia_m: 400, descricao: null },
    { tipo: "pausa", nome: "Pausa em trote", estimulo_id: null, repeticoes: 4, distancia_m: 200, descricao: "Sem pausa após o último estímulo" },
    { tipo: "desaquecimento", nome: "Desaquecimento", estimulo_id: null, repeticoes: 1, distancia_m: 1500, descricao: null },
  ],
  continuo: [{ tipo: "continuo", nome: "Contínuo", estimulo_id: null, repeticoes: 1, distancia_m: 5000, descricao: "Início e final graduais" }],
};

export function EditorTreino({ acao, inicial, estimulos, teste, excluir, voltar }: {
  acao: (e: EstadoTreino, f: FormData) => Promise<EstadoTreino>; inicial: ValoresTreino; estimulos: Estimulo[];
  teste: Teste | null; excluir?: () => Promise<void>; voltar: string;
}) {
  const [estado, enviar, salvando] = useActionState(acao, {} as EstadoTreino);
  const [mod, setMod] = useState(inicial.modalidade);
  const [segs, setSegs] = useState<Seg[]>(inicial.segs);
  const leve = estimulos.find((e) => e.nome === "Leve")?.id ?? null;
  const trote = estimulos.find((e) => e.nome.startsWith("Trote"))?.id ?? null;
  const km = useMemo(() => kmSegmentos(segs), [segs]);
  const set = (i: number, p: Partial<Seg>) => setSegs(segs.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const mover = (i: number, d: number) => { const n = [...segs]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); setSegs(n); };
  const aplicarModelo = (m: string) => setSegs(MODELOS[m].map((s) => ({ ...s, estimulo_id: s.tipo === "pausa" ? trote : s.tipo === "estimulo" ? null : leve })));

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="segs" value={JSON.stringify(segs)} />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 rounded-[20px] bg-surface p-5">
        <label className="flex flex-col gap-1 text-xs text-sub">Data<input name="data" type="date" required defaultValue={inicial.data} className={campo} /></label>
        <label className="flex flex-col gap-1 text-xs text-sub">Tipo
          <select name="modalidade" value={mod} onChange={(e) => setMod(e.target.value)} className={campo}>
            <option value="corrida">Corrida</option><option value="musculacao">Musculação</option><option value="mobilidade">Mobilidade</option>
            <option value="leve">Leve</option><option value="descanso">Descanso</option>
          </select></label>
        <label className="flex flex-col gap-1 text-xs text-sub">Título<input name="titulo" defaultValue={inicial.titulo} placeholder="Ex.: Intervalado 5 × 400 m" className={campo} /></label>
        {mod !== "descanso" && <>
          <label className="flex flex-col gap-1 text-xs text-sub">Método<input name="metodo" defaultValue={inicial.metodo} placeholder="Fracionado intervalado intensivo" className={campo} /></label>
          <label className="flex flex-col gap-1 text-xs text-sub">Objetivo<input name="objetivo" defaultValue={inicial.objetivo} placeholder="Potência aeróbica" className={campo} /></label>
          {mod === "corrida" ? <>
            <label className="flex flex-col gap-1 text-xs text-sub">FC preferencial<input name="fc_preferencial" defaultValue={inicial.fc_preferencial} placeholder="Z2 indicativa" className={campo} /></label>
            <label className="flex flex-col gap-1 text-xs text-sub">Indicador prioritário<input name="indicador" defaultValue={inicial.indicador} placeholder="Pace / FC + pace" className={campo} /></label>
          </> : <label className="flex flex-col gap-1 text-xs text-sub">Duração (min)<input name="duracao_min" inputMode="numeric" defaultValue={inicial.duracao_min} className={campo} /></label>}
          <label className="col-span-full flex flex-col gap-1 text-xs text-sub">Descrição para o aluno<textarea name="descricao" rows={2} defaultValue={inicial.descricao} className="rounded-lg border border-line bg-bg p-3 text-sm" /></label>
        </>}
      </section>

      {mod === "corrida" && (
        <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 font-[family-name:var(--font-display)] text-xl font-bold">Estrutura · <span className="text-cyan-ink">{fmtKm(km)}</span></h2>
            <span className="text-xs text-sub">Modelo:</span>
            <button type="button" onClick={() => aplicarModelo("intervalado")} className="h-8 rounded-full bg-raised px-3 text-xs font-semibold">Intervalado</button>
            <button type="button" onClick={() => aplicarModelo("continuo")} className="h-8 rounded-full bg-raised px-3 text-xs font-semibold">Contínuo</button>
          </div>
          {!teste && <p className="text-xs text-warning">Sem teste de corrida cadastrado: os paces aparecem depois que você registrar um teste no perfil do aluno.</p>}
          <div className="overflow-x-auto">
            <div className="flex min-w-[860px] flex-col gap-2">
              <div className="grid grid-cols-[130px_1fr_170px_70px_100px_130px_76px] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-sub">
                <span>Trecho</span><span>Nome / obs.</span><span>Intensidade</span><span>Vezes</span><span>Distância (m)</span><span>Pace</span><span></span>
              </div>
              {segs.map((s, i) => {
                const e = estimulos.find((x) => x.id === s.estimulo_id);
                return (
                  <div key={i} className="grid grid-cols-[130px_1fr_170px_70px_100px_130px_76px] items-center gap-2">
                    <select value={s.tipo} onChange={(ev) => set(i, { tipo: ev.target.value })} aria-label="Trecho" className={campo}>
                      {Object.entries(TIPO_SEG).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                    <input value={s.nome} onChange={(ev) => set(i, { nome: ev.target.value })} aria-label="Nome do trecho" className={campo} />
                    <select value={s.estimulo_id ?? ""} onChange={(ev) => set(i, { estimulo_id: ev.target.value || null })} aria-label="Intensidade" className={campo}>
                      <option value="">—</option>{estimulos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                    </select>
                    <input type="number" min={1} value={s.repeticoes} onChange={(ev) => set(i, { repeticoes: Number(ev.target.value) })} aria-label="Repetições" className={campo} />
                    <input type="number" min={0} step={50} value={s.distancia_m} onChange={(ev) => set(i, { distancia_m: Number(ev.target.value) })} aria-label="Distância em metros" className={campo} />
                    <span className="thz-num text-sm text-cyan-ink">{faixaPace(e, teste)?.texto ?? (e ? "Livre" : "")}</span>
                    <span className="flex gap-1">
                      <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir" className="rounded p-1 text-sub disabled:opacity-30"><ArrowUp size={16} aria-hidden /></button>
                      <button type="button" disabled={i === segs.length - 1} onClick={() => mover(i, 1)} aria-label="Descer" className="rounded p-1 text-sub disabled:opacity-30"><ArrowDown size={16} aria-hidden /></button>
                      <button type="button" onClick={() => setSegs(segs.filter((_, k) => k !== i))} aria-label="Remover trecho" className="rounded p-1 text-sub hover:text-urgent"><Trash2 size={16} aria-hidden /></button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <button type="button" onClick={() => setSegs([...segs, { tipo: "continuo", nome: "Trecho", estimulo_id: leve, repeticoes: 1, distancia_m: 1000, descricao: null }])}
            className="flex h-10 w-fit items-center gap-2 rounded-full bg-raised px-4 text-sm font-semibold"><Plus size={16} aria-hidden /> Adicionar trecho</button>
        </section>
      )}
      {mod !== "corrida" && mod !== "descanso" && mod !== "leve" && (
        <p className="rounded-[20px] bg-surface p-4 text-sm text-sub">A ficha de {mod === "musculacao" ? "musculação (exercícios, séries, cargas)" : "mobilidade (timer guiado)"} chega na próxima entrega. Por enquanto use título e descrição.</p>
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
