import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDias } from "@/lib/semanas";
import { hoje } from "@/lib/datas";

// Calendário de treinos do aluno (assinatura .ics). O link é secreto: quem tem o link vê os treinos.
const MOD: Record<string, string> = { corrida: "Corrida", musculacao: "Musculação", mobilidade: "Mobilidade", leve: "Leve", descanso: "Descanso" };

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function dobrar(linha: string) {
  // RFC 5545: linhas de até 75 bytes, continuação começa com espaço
  const out: string[] = []; let atual = ""; let bytes = 0;
  for (const ch of linha) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 74 : 75)) { out.push(atual); atual = ""; bytes = 0; }
    atual += ch; bytes += b;
  }
  out.push(atual);
  return out.join("\r\n ");
}
const d8 = (d: string) => d.replaceAll("-", "");

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response("não encontrado", { status: 404 });
  const admin = createAdminClient();
  const { data: aluno } = await admin.from("profiles").select("id,nome").eq("calendario_token", token).maybeSingle();
  if (!aluno) return new Response("não encontrado", { status: 404 });

  const { data: bloqueado } = await admin.rpc("plano_bloqueado", { p_aluno: aluno.id });
  const dia = hoje();
  const { data: treinos } = bloqueado === true ? { data: [] } : await admin.from("treinos")
    .select("id,data,modalidade,titulo,descricao,duracao_min,km_planejado,objetivo,blocos!inner(publicado)")
    .eq("aluno_id", aluno.id).eq("blocos.publicado", true)
    .gte("data", addDias(dia, -60)).lte("data", addDias(dia, 180)).order("data").order("ordem");

  const site = `${request.headers.get("x-forwarded-proto") ?? "https"}://${request.headers.get("host")}`;
  const agora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const linhas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//THZ Preparador Fisico//Treinos//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:THZ · Treinos", "X-WR-TIMEZONE:America/Sao_Paulo", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
  for (const t of treinos ?? []) {
    if (t.modalidade === "descanso") continue;
    const extra = [t.km_planejado ? `${Number(t.km_planejado).toLocaleString("pt-BR")} km` : null, t.duracao_min ? `${t.duracao_min} min` : null].filter(Boolean).join(" · ");
    const desc = [extra, t.objetivo, t.descricao, `Abrir no app: ${site}/treinos/${t.id}`].filter(Boolean).join("\n");
    linhas.push("BEGIN:VEVENT", `UID:${t.id}@thzpreparadorfisico`, `DTSTAMP:${agora}`,
      `DTSTART;VALUE=DATE:${d8(t.data)}`, `DTEND;VALUE=DATE:${d8(addDias(t.data, 1))}`,
      `SUMMARY:${esc(`THZ · ${MOD[t.modalidade] ?? t.modalidade} · ${t.titulo}`)}`, `DESCRIPTION:${esc(desc)}`,
      `URL:${site}/treinos/${t.id}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  linhas.push("END:VCALENDAR");
  return new Response(linhas.map(dobrar).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="thz-treinos.ics"', "Cache-Control": "private, max-age=900" },
  });
}
