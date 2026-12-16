// Estrutura de uma sessão de corrida: trechos simples e grupos "Repetir N×" (tiro + recuperação).
import { faixaPace, type Estimulo, type Teste } from "./ritmos";

export type SegDB = {
  tipo: string; nome: string; estimulo_id: string | null; repeticoes: number | null;
  distancia_m: number | null; duracao_seg: number | null; descricao: string | null; grupo: number | null;
};
export type Medida = { modo: "dist" | "tempo"; distancia_m: number; duracao_seg: number };
export type ItemSimples = { kind: "simples"; tipo: string; nome: string; estimulo_id: string | null; medida: Medida; descricao: string | null };
export type ItemGrupo = {
  kind: "grupo"; vezes: number; aposUltimo: boolean;
  tiro: { estimulo_id: string | null; medida: Medida; descricao: string | null };
  rec: { estimulo_id: string | null; medida: Medida };
};
export type Item = ItemSimples | ItemGrupo;

const medidaDe = (s: SegDB): Medida =>
  s.duracao_seg && !s.distancia_m
    ? { modo: "tempo", distancia_m: 0, duracao_seg: s.duracao_seg }
    : { modo: "dist", distancia_m: s.distancia_m ?? 0, duracao_seg: s.duracao_seg ?? 0 };

export function paraItens(segs: SegDB[]): Item[] {
  const itens: Item[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const prox = segs[i + 1];
    if (s.tipo === "estimulo" && s.grupo != null && prox && prox.tipo === "pausa" && prox.grupo === s.grupo) {
      const vezes = s.repeticoes ?? 1;
      itens.push({
        kind: "grupo", vezes, aposUltimo: (prox.repeticoes ?? 0) >= vezes,
        tiro: { estimulo_id: s.estimulo_id, medida: medidaDe(s), descricao: s.descricao },
        rec: { estimulo_id: prox.estimulo_id, medida: medidaDe(prox) },
      });
      i++;
    } else if (s.tipo === "estimulo" && s.grupo != null) {
      itens.push({ kind: "grupo", vezes: s.repeticoes ?? 1, aposUltimo: false,
        tiro: { estimulo_id: s.estimulo_id, medida: medidaDe(s), descricao: s.descricao },
        rec: { estimulo_id: null, medida: { modo: "tempo", distancia_m: 0, duracao_seg: 0 } } });
    } else {
      // repetições simples (ex.: "5 × 400 m" sem grupo) viram um grupo sem recuperação
      if ((s.repeticoes ?? 1) > 1 && s.tipo === "estimulo") {
        itens.push({ kind: "grupo", vezes: s.repeticoes ?? 1, aposUltimo: false,
          tiro: { estimulo_id: s.estimulo_id, medida: medidaDe(s), descricao: s.descricao },
          rec: { estimulo_id: null, medida: { modo: "tempo", distancia_m: 0, duracao_seg: 0 } } });
      } else {
        itens.push({ kind: "simples", tipo: s.tipo, nome: s.nome, estimulo_id: s.estimulo_id, medida: medidaDe(s), descricao: s.descricao });
      }
    }
  }
  return itens;
}

const med = (m: Medida) => (m.modo === "tempo" ? { distancia_m: null, duracao_seg: Math.round(m.duracao_seg) || null } : { distancia_m: Math.round(m.distancia_m) || null, duracao_seg: null });

export function paraSegmentos(itens: Item[]): SegDB[] {
  const out: SegDB[] = [];
  let g = 0;
  for (const it of itens) {
    if (it.kind === "simples") {
      out.push({ tipo: it.tipo, nome: it.nome || it.tipo, estimulo_id: it.estimulo_id, repeticoes: 1, ...med(it.medida), descricao: it.descricao, grupo: null });
    } else {
      g++;
      out.push({ tipo: "estimulo", nome: "Tiro", estimulo_id: it.tiro.estimulo_id, repeticoes: it.vezes, ...med(it.tiro.medida), descricao: it.tiro.descricao, grupo: g });
      const recVal = it.rec.medida.modo === "tempo" ? it.rec.medida.duracao_seg : it.rec.medida.distancia_m;
      const nRec = it.aposUltimo ? it.vezes : it.vezes - 1;
      if (recVal > 0 && nRec > 0) {
        out.push({ tipo: "pausa", nome: "Recuperação", estimulo_id: it.rec.estimulo_id, repeticoes: nRec, ...med(it.rec.medida),
          descricao: it.aposUltimo ? null : "Sem recuperação após o último", grupo: g });
      }
    }
  }
  return out;
}

/** Km planejado. Trechos por tempo usam o meio da faixa de pace (estimativa). */
export function kmPlanejado(segs: SegDB[], est: Map<string, Estimulo>, teste: Teste | null) {
  let km = 0; let estimado = false;
  for (const s of segs) {
    const n = s.repeticoes ?? 1;
    if (s.distancia_m) km += (n * s.distancia_m) / 1000;
    else if (s.duracao_seg) {
      const p = faixaPace(s.estimulo_id ? est.get(s.estimulo_id) : null, teste);
      if (p) { km += (n * s.duracao_seg) / ((p.rapido + p.lento) / 2); estimado = true; }
    }
  }
  return { km: Math.round(km * 100) / 100, estimado };
}

export function fmtTempo(seg: number) {
  const s = Math.round(seg);
  if (s >= 3600) return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
  return s % 60 === 0 && s >= 60 ? `${s / 60} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtMedida(m: Medida) {
  if (m.modo === "tempo") return fmtTempo(m.duracao_seg);
  return m.distancia_m >= 1000 && m.distancia_m % 100 === 0 ? `${(m.distancia_m / 1000).toLocaleString("pt-BR")} km` : `${m.distancia_m} m`;
}
