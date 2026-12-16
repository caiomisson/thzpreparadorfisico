import { Flag, LinkHorizontal, LogOut } from "lucide-react";
import { cookies, headers } from "next/headers";
import { idade, requireAluno } from "@/lib/auth";
import { Card, PageTitle, Tag, type Modalidade } from "@/components/ui";
import { novoLinkCalendario, registrarPeso, salvarMeta } from "./actions";
import { CalendarioCelular } from "./calendario";
import { TemaToggle } from "./tema-toggle";

const STATUS: Record<string, { label: string; cls: string }> = {
  ativo: { label: "Ativo", cls: "text-lime-ink" }, gratuito: { label: "Gratuito", cls: "text-lime-ink" },
  a_vencer: { label: "A vencer", cls: "text-warning" }, vencido: { label: "Vencido", cls: "text-urgent" },
  bloqueado: { label: "Bloqueado", cls: "text-sub" },
};

export default async function Perfil() {
  const { supabase, perfil } = await requireAluno();
  const [{ data: peso }, { data: meta }, { data: plano }] = await Promise.all([
    supabase.from("peso_historico").select("peso_kg").eq("aluno_id", perfil.id)
      .order("registrado_em", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("metas").select("titulo,data").eq("aluno_id", perfil.id).eq("ativa", true).maybeSingle(),
    supabase.from("assinatura_atual").select("plano_nome,vencimento,status").eq("aluno_id", perfil.id).maybeSingle(),
  ]);
  const tema = (await cookies()).get("thz-tema")?.value === "escuro" ? "escuro" : perfil.tema;
  const linha = "flex items-center gap-3 border-b border-line py-3";
  const h = await headers();
  const icsUrl = `https://${h.get("host")}/api/calendario/${perfil.calendario_token}.ics`;

  return (
    <>
      <PageTitle>Perfil</PageTitle>
      <div className="flex items-center gap-3.5">
        <div className="thz-num flex size-16 items-center justify-center rounded-full bg-raised text-2xl text-lime-ink">
          {perfil.nome.split(" ").map((p) => p[0]).slice(0, 2).join("") || "?"}
        </div>
        <div className="min-w-0">
          <p className="font-[family-name:var(--font-display)] text-[22px] font-bold">{perfil.nome || "Aluno"}</p>
          <p className="truncate text-[13px] text-sub">{perfil.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{perfil.modalidades.map((m) => <Tag key={m} mod={m as Modalidade} />)}</div>
        </div>
      </div>

      <Card className="py-1">
        <div className={linha}><span className="flex-1 text-sm text-sub">Idade</span><b>{idade(perfil.data_nascimento) ?? "—"} anos</b></div>
        <div className={linha}><span className="flex-1 text-sm text-sub">Altura</span>
          <b>{perfil.altura_cm ? `${(perfil.altura_cm / 100).toFixed(2).replace(".", ",")} m` : "—"}</b></div>
        <form action={registrarPeso} className={linha}>
          <label htmlFor="peso" className="flex-1 text-sm text-sub">Peso atual (kg)</label>
          <input id="peso" name="peso" inputMode="decimal" defaultValue={peso?.peso_kg ? String(peso.peso_kg).replace(".", ",") : ""}
            className="h-10 w-20 rounded-lg border border-line bg-bg text-center font-semibold" />
          <button className="h-10 rounded-full bg-raised px-3 text-[13px] font-semibold text-lime-ink">Salvar</button>
        </form>
        <div className="py-3">
          <p className="text-sm text-sub">Lesões / restrições</p>
          <p className="text-sm">{perfil.lesoes_restricoes || "Nenhuma informada"}</p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <span className="thz-overline flex items-center gap-1.5"><Flag size={14} aria-hidden /> Minha meta / competição</span>
        {meta && <p className="font-semibold">{meta.titulo} · {meta.data.split("-").reverse().join("/")}</p>}
        <form action={salvarMeta} className="grid grid-cols-2 gap-2">
          <input name="titulo" required placeholder="Ex.: Meia Maratona 21 km"
            className="col-span-2 h-11 rounded-lg border border-line bg-bg px-3" aria-label="Nome da meta" />
          <input name="data" type="date" required className="h-11 rounded-lg border border-line bg-bg px-3" aria-label="Data" />
          <select name="tipo" className="h-11 rounded-lg border border-line bg-bg px-3" aria-label="Tipo">
            <option value="competicao">Competição</option><option value="meta">Meta</option>
          </select>
          <button className="col-span-2 h-11 rounded-full bg-lime font-semibold text-on-accent">
            {meta ? "Trocar meta" : "Criar meta"}
          </button>
        </form>
      </Card>

      <Card className="flex items-center gap-3">
        <div className="flex-1"><span className="thz-overline">Meu plano</span>
          <p className="mt-1 font-semibold">{plano ? `${plano.plano_nome}${plano.vencimento ? ` · vence em ${plano.vencimento.split("-").reverse().join("/")}` : ""}` : "Sem plano cadastrado"}</p></div>
        {plano && <span className={`text-xs font-semibold ${STATUS[plano.status]?.cls}`}>● {STATUS[plano.status]?.label}</span>}
      </Card>

      <Card className="flex flex-col gap-3">
        <span className="thz-overline">Aparência</span>
        <TemaToggle atual={tema} />
      </Card>

      <Card className="py-1">
        <div className="pt-3"><span className="thz-overline">Calendário e conexões</span></div>
        <CalendarioCelular https={icsUrl} novoLink={novoLinkCalendario} />
        <div className={linha}><LinkHorizontal size={18} aria-hidden /><span className="flex-1 text-sm">Strava</span><span className="text-xs text-sub">Em breve</span></div>
        <div className="flex items-center gap-3 py-3"><LinkHorizontal size={18} aria-hidden /><span className="flex-1 text-sm">Garmin</span><span className="text-xs text-sub">Em breve</span></div>
      </Card>

      <form action="/auth/sair" method="post">
        <button className="flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold text-sub shadow-[inset_0_0_0_1.5px_var(--line)]">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </form>
    </>
  );
}
