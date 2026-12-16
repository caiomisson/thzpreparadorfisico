import Link from "next/link";
import { cookies } from "next/headers";
import { requireAluno } from "@/lib/auth";
import { addDias, domingoDe, MESES } from "@/lib/semanas";
import { hoje } from "@/lib/datas";
import { fmtPace } from "@/lib/ritmos";
import { fmtTempo } from "@/lib/estrutura";
import { PageTitle } from "@/components/ui";
import { GraficoBarras, GraficoLinha, type Cores } from "@/components/graficos";

const PALETA = {
  claro: { fundo: "#FFFFFF", grade: "#DDE1E5", texto: "#5B636E", contexto: "#DDE1E5", cyan: "#00776E", lime: "#4F6B00", ink: "#121417" },
  escuro: { fundo: "#1C2024", grade: "#2C3238", texto: "#9CA3AF", contexto: "#3A4148", cyan: "#00A396", lime: "#B8F200", ink: "#FFFFFF" },
};
const FILTROS = [["geral", "Geral"], ["forca", "Força"], ["corrida", "Corrida"]] as const;
const um = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] ?? null : x ?? null);

function Card({ titulo, valor, sub, children }: { titulo: string; valor?: React.ReactNode; sub?: string; children?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-[20px] bg-surface p-4">
      <p className="thz-overline">{titulo}</p>
      {valor != null && <p className="thz-num text-[30px] leading-[34px]">{valor}{sub && <span className="ml-1 text-[15px] font-normal text-sub">{sub}</span>}</p>}
      {children}
    </section>
  );
}

export default async function Progresso({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { supabase, perfil } = await requireAluno();
  const f = (await searchParams).f ?? "geral";
  const tema = (await cookies()).get("thz-tema")?.value === "escuro" ? "escuro" : "claro";
  const p = PALETA[tema];
  const cor = (serie: string): Cores => ({ serie, contexto: p.contexto, grade: p.grade, texto: p.texto, fundo: p.fundo });
  const g = new Set(perfil.graficos);
  const dia = hoje();
  const semanas = Array.from({ length: 10 }, (_, i) => addDias(domingoDe(dia), (i - 9) * 7));
  const desde = semanas[0];
  const rot = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;
  const semDe = (d: string) => domingoDe(d);

  const [{ data: treinos }, { data: pesos }, { data: corridas }, { data: series }, { data: perfilPace }] = await Promise.all([
    supabase.from("treinos").select("data,modalidade,km_planejado,execucoes(concluido_em,min_reais,km_real)").eq("aluno_id", perfil.id).gte("data", desde).lte("data", addDias(domingoDe(dia), 6)),
    supabase.from("peso_historico").select("peso_kg,registrado_em").eq("aluno_id", perfil.id).order("registrado_em"),
    supabase.from("atividades_corrida").select("data,distancia_km,duracao_seg").eq("aluno_id", perfil.id).order("data"),
    supabase.from("series_registradas").select("reps,carga_kg,registrado_em,item_id,treino_musculacao(exercicios(nome,grupo_muscular)),execucoes!inner(aluno_id)").eq("execucoes.aluno_id", perfil.id),
    supabase.from("profiles").select("distancias_pace_km").eq("id", perfil.id).single(),
  ]);

  // ---------- Geral ----------
  const ativos = (treinos ?? []).filter((t) => t.modalidade !== "descanso");
  const consist = semanas.map((s) => {
    const ts = ativos.filter((t) => semDe(t.data) === s && t.data <= dia);
    return { rotulo: rot(s), contexto: ts.length, valor: ts.filter((t) => um(t.execucoes)?.concluido_em).length };
  });
  const totPresc = consist.reduce((a, x) => a + (x.contexto ?? 0), 0);
  const totFeito = consist.reduce((a, x) => a + (x.valor ?? 0), 0);
  const minutos = semanas.map((s) => ({ rotulo: rot(s), valor: Math.round(ativos.filter((t) => semDe(t.data) === s).reduce((a, t) => a + Number(um(t.execucoes)?.min_reais ?? 0), 0)) }));
  const pesoSerie = (pesos ?? []).map((x) => ({ rotulo: rot(x.registrado_em.slice(0, 10)), valor: Number(x.peso_kg) }));
  const pesoAtual = pesoSerie.at(-1)?.valor; const pesoIni = pesoSerie[0]?.valor;

  // ---------- Força ----------
  type Serie = { reps: number | null; carga_kg: number | null; registrado_em: string; treino_musculacao: unknown };
  const ss = ((series ?? []) as Serie[]).map((x) => { const tm = um(x.treino_musculacao as { exercicios: unknown } | null); const e = um(tm?.exercicios as { nome: string; grupo_muscular: string | null } | null);
    return { vol: Number(x.reps ?? 0) * Number(x.carga_kg ?? 0), carga: Number(x.carga_kg ?? 0), data: x.registrado_em.slice(0, 10), nome: e?.nome ?? "Exercício", grupo: e?.grupo_muscular ?? "Outros" }; });
  const volSemana = semanas.map((s) => ({ rotulo: rot(s), valor: Math.round(ss.filter((x) => semDe(x.data) === s).reduce((a, x) => a + x.vol, 0)) }));
  const porGrupo = Object.entries(ss.filter((x) => x.data >= addDias(dia, -28)).reduce<Record<string, number>>((a, x) => ({ ...a, [x.grupo]: (a[x.grupo] ?? 0) + x.vol }), {}))
    .sort((a, b) => b[1] - a[1]);
  const prs = Object.entries(ss.reduce<Record<string, { carga: number; data: string }>>((a, x) => (x.carga > (a[x.nome]?.carga ?? 0) ? { ...a, [x.nome]: { carga: x.carga, data: x.data } } : a), {}))
    .sort((a, b) => a[0].localeCompare(b[0]));

  // ---------- Corrida ----------
  const cs = corridas ?? [];
  const kmSemana = semanas.map((s) => ({
    rotulo: rot(s), valor: Math.round(cs.filter((c) => semDe(c.data) === s).reduce((a, c) => a + Number(c.distancia_km), 0) * 10) / 10,
    contexto: Math.round((treinos ?? []).filter((t) => semDe(t.data) === s && t.modalidade === "corrida").reduce((a, t) => a + Number(t.km_planejado ?? 0), 0) * 10) / 10,
  }));
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1 - (5 - i), 1)); return d.toISOString().slice(0, 7); });
  const kmMes = meses.map((m) => ({ rotulo: MESES[Number(m.slice(5, 7)) - 1].slice(0, 3), valor: Math.round(cs.filter((c) => c.data.startsWith(m)).reduce((a, c) => a + Number(c.distancia_km), 0) * 10) / 10 }));
  const distancias = ((perfilPace?.distancias_pace_km as number[] | null) ?? [5, 10, 21]).map(Number);
  const melhorPace = distancias.map((d) => {
    const ok = cs.filter((c) => Number(c.distancia_km) >= d * 0.95);
    const best = ok.reduce<{ pace: number; data: string; km: number } | null>((b, c) => { const pace = c.duracao_seg / Number(c.distancia_km); return !b || pace < b.pace ? { pace, data: c.data, km: Number(c.distancia_km) } : b; }, null);
    const serie = ok.map((c) => ({ rotulo: rot(c.data), valor: Math.round(c.duracao_seg / Number(c.distancia_km)) }));
    return { d, best, serie };
  });

  const vazio = (txt: string) => <p className="text-sm text-sub">{txt}</p>;
  const mostra = {
    geral: g.has("consistencia") || g.has("peso") || g.has("atividade"),
    forca: g.has("forca_carga_total") || g.has("forca_prs"),
    corrida: g.has("corrida_km") || g.has("corrida_pace") || g.has("corrida_prs"),
  };

  return (
    <>
      <PageTitle>Progresso</PageTitle>
      <nav aria-label="Filtro" className="flex gap-1 rounded-full bg-surface p-1">
        {FILTROS.map(([k, l]) => (
          <Link key={k} href={`/progresso?f=${k}`} aria-current={f === k ? "page" : undefined}
            className={`flex h-10 flex-1 items-center justify-center rounded-full text-[13px] font-semibold ${f === k ? "bg-lime text-on-accent" : "text-sub"}`}>{l}</Link>
        ))}
      </nav>

      {f === "geral" && (<>
        {!mostra.geral && vazio("Nenhum gráfico geral habilitado pelo treinador.")}
        {g.has("consistencia") && (
          <Card titulo="Consistência · últimas 10 semanas" valor={`${totFeito}`} sub={`de ${totPresc} treinos`}>
            <GraficoBarras dados={consist} cores={cor(p.lime)} unidade="treinos" nomeValor="Concluídos" nomeContexto="Prescritos" />
            <p className="flex gap-4 text-xs text-sub"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: p.contexto }} />Prescritos</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: p.lime }} />Concluídos</span></p>
          </Card>
        )}
        {g.has("peso") && (
          <Card titulo="Peso corporal" valor={pesoAtual != null ? pesoAtual.toLocaleString("pt-BR") : "—"} sub={pesoAtual != null ? `kg${pesoIni != null && pesoSerie.length > 1 ? ` · ${(pesoAtual - pesoIni >= 0 ? "+" : "")}${(pesoAtual - pesoIni).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg desde o início` : ""}` : undefined}>
            {pesoSerie.length > 1 ? <GraficoLinha dados={pesoSerie} cores={cor(p.ink)} unidade="kg" nomeValor="Peso" /> : vazio("Registre seu peso no Perfil para ver a evolução.")}
          </Card>
        )}
        {g.has("atividade") && (
          <Card titulo="Atividade · minutos por semana" valor={minutos.reduce((a, x) => a + (x.valor ?? 0), 0)} sub="min em 10 semanas">
            <GraficoBarras dados={minutos} cores={cor(p.cyan)} unidade="min" nomeValor="Minutos" />
          </Card>
        )}
      </>)}

      {f === "forca" && (<>
        {!mostra.forca && vazio("Os gráficos de força não estão habilitados para você.")}
        {g.has("forca_carga_total") && (<>
          <Card titulo="Carga total por semana (reps × kg)" valor={(volSemana.at(-1)?.valor ?? 0).toLocaleString("pt-BR")} sub="kg nesta semana">
            {ss.length ? <GraficoBarras dados={volSemana} cores={cor(p.lime)} unidade="kg" nomeValor="Carga total" /> : vazio("Registre cargas nas séries de musculação para ver a evolução.")}
          </Card>
          {porGrupo.length > 0 && (
            <Card titulo="Carga por músculo / região · últimos 28 dias">
              <div className="flex flex-col gap-2">
                {porGrupo.map(([grupo, v]) => (
                  <div key={grupo} className="flex flex-col gap-1">
                    <div className="flex justify-between text-sm"><span>{grupo}</span><b className="thz-num">{Math.round(v).toLocaleString("pt-BR")} kg</b></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full" style={{ width: `${(v / porGrupo[0][1]) * 100}%`, background: p.lime }} /></div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>)}
        {g.has("forca_prs") && (
          <Card titulo="Maiores cargas (PRs)">
            {prs.length ? <ul className="flex flex-col divide-y divide-line text-sm">{prs.map(([n, x]) => <li key={n} className="flex justify-between py-2"><span>{n}</span><span><b className="thz-num">{x.carga.toLocaleString("pt-BR")} kg</b> <span className="text-xs text-sub">{rot(x.data)}</span></span></li>)}</ul> : vazio("Sem cargas registradas ainda.")}
          </Card>
        )}
      </>)}

      {f === "corrida" && (<>
        {!mostra.corrida && vazio("Os gráficos de corrida não estão habilitados para você.")}
        {g.has("corrida_km") && (<>
          <Card titulo="Km por semana" valor={(kmSemana.at(-1)?.valor ?? 0).toLocaleString("pt-BR")} sub={`km · planejado ${(kmSemana.at(-1)?.contexto ?? 0).toLocaleString("pt-BR")}`}>
            <GraficoBarras dados={kmSemana} cores={cor(p.cyan)} unidade="km" nomeValor="Realizado" nomeContexto="Planejado" />
            <p className="flex gap-4 text-xs text-sub"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: p.contexto }} />Planejado</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: p.cyan }} />Realizado</span></p>
          </Card>
          <Card titulo="Km por mês" valor={(kmMes.at(-1)?.valor ?? 0).toLocaleString("pt-BR")} sub="km neste mês">
            <GraficoBarras dados={kmMes} cores={cor(p.cyan)} unidade="km" nomeValor="Km" />
          </Card>
        </>)}
        {g.has("corrida_pace") && melhorPace.map(({ d, best, serie }) => (
          <Card key={d} titulo={`Pace em ${d.toLocaleString("pt-BR")} km ou mais`} valor={best ? fmtPace(best.pace) : "—"} sub={best ? `/km · melhor em ${rot(best.data)}` : undefined}>
            {serie.length > 1 ? <GraficoLinha dados={serie} cores={cor(p.cyan)} unidade="s/km" nomeValor="Pace (s/km)" inverter /> : vazio(best ? "Mais corridas nessa distância formam o gráfico." : "Ainda sem corridas nessa distância.")}
          </Card>
        ))}
        {g.has("corrida_prs") && (
          <Card titulo="Recordes e consistência">
            <ul className="flex flex-col divide-y divide-line text-sm">
              {melhorPace.map(({ d, best }) => <li key={d} className="flex justify-between py-2"><span>{d.toLocaleString("pt-BR")} km</span><span>{best ? <><b className="thz-num">{fmtTempo(best.pace * d)}</b> <span className="text-xs text-sub">estimado pelo pace</span></> : "—"}</span></li>)}
              <li className="flex justify-between py-2"><span>Corridas registradas</span><b className="thz-num">{cs.length}</b></li>
            </ul>
          </Card>
        )}
      </>)}
    </>
  );
}
