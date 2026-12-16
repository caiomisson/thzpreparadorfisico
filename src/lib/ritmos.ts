// Cálculo de ritmos (pace) e zonas de FC — mesma lógica da planilha do treinador.
//
// Velocidade de referência = velocidade equivalente de 3 km, obtida do teste
// mais recente até a data do treino:  tempo_3km = tempo × (3000 / distância)^1,06
// Pace de um estímulo = 1000 m ÷ (v_ref × %).  O % maior dá o pace mais rápido.
// Zonas de FC (Karvonen) = FC repouso + (FC pico − FC repouso) × %.

export type Teste = { data: string; distancia_m: number; tempo_seg: number };
export type Estimulo = { id: string; nome: string; pct_min: number | null; pct_max: number | null; fc_preferencial: string | null };
export type Zona = { zona: string; pct_min: number; pct_max: number };

export const EXPOENTE = 1.06;

export function tempo3km(t: Teste) {
  return Number(t.tempo_seg) * Math.pow(3000 / Number(t.distancia_m), EXPOENTE);
}

/** Teste mais recente até a data; se nenhum for anterior, usa o mais antigo. */
export function testeVigente(testes: Teste[], data: string) {
  const ord = [...testes].sort((a, b) => a.data.localeCompare(b.data));
  const ate = ord.filter((t) => t.data <= data);
  return ate.length ? ate[ate.length - 1] : ord[0] ?? null;
}

export function fmtPace(segPorKm: number) {
  const s = Math.round(segPorKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Faixa de pace "4:08–4:20/km" para o estímulo, ou null se for autosselecionado/sem teste. */
export function faixaPace(est: Pick<Estimulo, "pct_min" | "pct_max"> | null | undefined, teste: Teste | null) {
  if (!est || est.pct_min == null || est.pct_max == null || !teste) return null;
  const paceRef = tempo3km(teste) / 3; // s/km a 100%
  const rapido = paceRef / Number(est.pct_max);
  const lento = paceRef / Number(est.pct_min);
  return { rapido, lento, texto: `${fmtPace(rapido)}–${fmtPace(lento)}/km` };
}

export function zonasFc(zonas: Zona[], fcRepouso: number | null, fcPico: number | null) {
  if (!fcRepouso || !fcPico) return [];
  const reserva = fcPico - fcRepouso;
  return zonas.map((z) => ({
    zona: z.zona,
    min: Math.ceil(fcRepouso + reserva * Number(z.pct_min)),
    max: Number(z.pct_max) >= 1 ? fcPico : Math.ceil(fcRepouso + reserva * Number(z.pct_max)) - 1,
  }));
}

export type Segmento = {
  id?: string; ordem: number; tipo: string; nome: string; estimulo_id: string | null;
  repeticoes: number | null; distancia_m: number | null; duracao_seg?: number | null; descricao: string | null;
};

export function kmSegmentos(segs: Pick<Segmento, "repeticoes" | "distancia_m">[]) {
  return segs.reduce((t, s) => t + (s.repeticoes ?? 1) * (s.distancia_m ?? 0), 0) / 1000;
}

export function fmtKm(km: number) {
  return `${Number(km.toFixed(2)).toLocaleString("pt-BR")} km`;
}

export function fmtDist(m: number) {
  return m >= 1000 && m % 100 === 0 ? `${(m / 1000).toLocaleString("pt-BR")} km` : `${m} m`;
}

export const TIPO_SEG: Record<string, string> = {
  aquecimento: "Aquecimento", estimulo: "Estímulo", pausa: "Pausa", desaquecimento: "Desaquecimento", continuo: "Contínuo",
};

export const ESCALAS = {
  pse10: { nome: "PSE 1–10", min: 1, max: 10, rotulos: { 1: "Muito leve", 3: "Leve", 5: "Moderado", 7: "Difícil", 9: "Muito difícil", 10: "Máximo" } as Record<number, string> },
  borg20: { nome: "Borg 6–20", min: 6, max: 20, rotulos: { 6: "Nenhum", 9: "Muito leve", 11: "Leve", 13: "Algo intenso", 15: "Intenso", 17: "Muito intenso", 19: "Extremamente intenso", 20: "Máximo" } as Record<number, string> },
} as const;
export type Escala = keyof typeof ESCALAS;

export function rotuloEsforco(escala: Escala, v: number) {
  const r = ESCALAS[escala].rotulos;
  const chaves = Object.keys(r).map(Number).filter((k) => k <= v);
  return chaves.length ? r[Math.max(...chaves)] : "";
}
