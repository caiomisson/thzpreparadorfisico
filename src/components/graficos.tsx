"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type Cores = { serie: string; contexto: string; grade: string; texto: string; fundo: string };
type Ponto = { rotulo: string; valor: number | null; contexto?: number | null };

function Dica({ active, payload, label, unidade, nomeValor, nomeContexto }: {
  active?: boolean; payload?: { dataKey: string; value: number }[]; label?: string; unidade: string; nomeValor: string; nomeContexto?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-nav">
      <p className="font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-sub">{p.dataKey === "contexto" ? nomeContexto : nomeValor}: <b className="text-ink">{p.value?.toLocaleString("pt-BR")} {unidade}</b></p>
      ))}
    </div>
  );
}

const eixo = (c: Cores) => ({ stroke: c.grade, tick: { fill: c.texto, fontSize: 11 }, tickLine: false, axisLine: false });

export function GraficoBarras({ dados, cores, unidade, nomeValor, nomeContexto, altura = 180 }: {
  dados: Ponto[]; cores: Cores; unidade: string; nomeValor: string; nomeContexto?: string; altura?: number;
}) {
  return (
    <div style={{ height: altura }} role="img" aria-label={`${nomeValor} por período`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} barGap={2} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={cores.grade} strokeDasharray="3 4" />
          <XAxis dataKey="rotulo" {...eixo(cores)} interval="preserveStartEnd" />
          <YAxis {...eixo(cores)} width={44} allowDecimals={false} />
          <Tooltip cursor={{ fill: cores.grade, opacity: 0.4 }} content={<Dica unidade={unidade} nomeValor={nomeValor} nomeContexto={nomeContexto} />} />
          {nomeContexto && <Bar dataKey="contexto" fill={cores.contexto} radius={[4, 4, 0, 0]} maxBarSize={14} />}
          <Bar dataKey="valor" fill={cores.serie} radius={[4, 4, 0, 0]} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GraficoLinha({ dados, cores, unidade, nomeValor, altura = 170, inverter = false }: {
  dados: Ponto[]; cores: Cores; unidade: string; nomeValor: string; altura?: number; inverter?: boolean;
}) {
  return (
    <div style={{ height: altura }} role="img" aria-label={`${nomeValor} ao longo do tempo`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={cores.grade} strokeDasharray="3 4" />
          <XAxis dataKey="rotulo" {...eixo(cores)} interval="preserveStartEnd" />
          <YAxis {...eixo(cores)} width={44} domain={["auto", "auto"]} reversed={inverter} />
          <Tooltip cursor={{ stroke: cores.texto, strokeDasharray: "3 3" }} content={<Dica unidade={unidade} nomeValor={nomeValor} />} />
          <Line type="monotone" dataKey="valor" stroke={cores.serie} strokeWidth={2} connectNulls
            dot={{ r: 4, fill: cores.serie, stroke: cores.fundo, strokeWidth: 2 }} activeDot={{ r: 6, stroke: cores.fundo, strokeWidth: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
