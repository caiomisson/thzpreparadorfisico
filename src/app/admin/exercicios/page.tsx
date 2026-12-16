import { Pencil, Trash2, Video } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { BotaoConfirmar } from "@/components/admin/confirmar";
import { Tag, type Modalidade } from "@/components/ui";
import { VideoLoop, infoVideo } from "@/components/video-loop";
import { excluirExercicio, salvarExercicio } from "./actions";

const campo = "h-10 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-lime-ink";
const FILTROS = [["todos", "Todos"], ["musculacao", "Musculação"], ["mobilidade", "Mobilidade"], ["corrida", "Corrida"]];

function Form({ e }: { e?: { id: string; nome: string; modalidade: string; grupo_muscular: string | null; descricao: string | null; video_url: string | null } }) {
  return (
    <form action={salvarExercicio} className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
      {e && <input type="hidden" name="id" value={e.id} />}
      <input name="nome" required defaultValue={e?.nome} placeholder="Nome (ex.: Supino reto com barra)" aria-label="Nome" className={campo} />
      <select name="modalidade" defaultValue={e?.modalidade ?? "musculacao"} aria-label="Modalidade" className={campo}>
        <option value="musculacao">Musculação</option><option value="mobilidade">Mobilidade</option><option value="corrida">Corrida (educativos)</option>
      </select>
      <input name="grupo_muscular" defaultValue={e?.grupo_muscular ?? ""} placeholder="Músculo / região (ex.: Peito)" aria-label="Grupo muscular" className={campo} />
      <input name="video_url" type="url" defaultValue={e?.video_url ?? ""} placeholder="Link do vídeo (YouTube, Vimeo ou .mp4)" aria-label="Link do vídeo" className={campo} />
      <input name="descricao" defaultValue={e?.descricao ?? ""} placeholder="Dica de execução (opcional)" aria-label="Descrição" className={`${campo} col-span-full`} />
      <button className="h-10 rounded-full bg-lime px-5 text-sm font-semibold text-on-accent">{e ? "Salvar" : "Adicionar exercício"}</button>
    </form>
  );
}

export default async function Exercicios({ searchParams }: { searchParams: Promise<{ m?: string; q?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  let q = supabase.from("exercicios").select("*").order("nome");
  if (sp.m && sp.m !== "todos") q = q.eq("modalidade", sp.m);
  if (sp.q) q = q.ilike("nome", `%${sp.q}%`);
  const { data: lista } = await q;
  return (
    <>
      <AdminTitle>Exercícios e vídeos</AdminTitle>
      <p className="-mt-3 text-sm text-sub">Cadastre o vídeo por link (YouTube, Vimeo ou arquivo .mp4). O aluno vê em loop e sem áudio. O “Músculo / região” alimenta o gráfico de carga por região.</p>
      <section className="rounded-[20px] bg-surface p-5"><Form /></section>
      <form className="flex flex-wrap items-center gap-2">
        {FILTROS.map(([v, l]) => (
          <button key={v} name="m" value={v} className={`h-9 rounded-full px-3.5 text-[13px] font-semibold ${(sp.m ?? "todos") === v ? "bg-lime text-on-accent" : "bg-surface text-sub"}`}>{l}</button>
        ))}
        <input name="q" defaultValue={sp.q} placeholder="Buscar exercício" aria-label="Buscar exercício" className={`${campo} ml-auto w-56`} />
      </form>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {(lista ?? []).map((e) => (
          <article key={e.id} className="flex flex-col gap-3 rounded-[20px] bg-surface p-4">
            {infoVideo(e.video_url) ? <VideoLoop url={e.video_url} titulo={e.nome} /> :
              <div className="flex aspect-video items-center justify-center gap-2 rounded-[16px] bg-raised text-sm text-sub"><Video size={18} aria-hidden /> Sem vídeo</div>}
            <div className="flex items-start gap-2">
              <div className="flex-1"><p className="font-semibold">{e.nome}</p><p className="text-[13px] text-sub">{e.grupo_muscular ?? "—"}</p></div>
              <Tag mod={e.modalidade as Modalidade} />
            </div>
            {e.descricao && <p className="text-[13px]">{e.descricao}</p>}
            <details className="rounded-[12px] bg-bg p-3">
              <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold"><Pencil size={14} aria-hidden /> Editar</summary>
              <div className="mt-3"><Form e={e} /></div>
              <form action={excluirExercicio} className="mt-2"><input type="hidden" name="id" value={e.id} />
                <BotaoConfirmar mensagem="Excluir este exercício? Ele sai das fichas em que aparece." className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-urgent shadow-[inset_0_0_0_1.5px_var(--urgent)]"><Trash2 size={14} aria-hidden /> Excluir</BotaoConfirmar>
              </form>
            </details>
          </article>
        ))}
        {(lista ?? []).length === 0 && <p className="text-sm text-sub">Nenhum exercício ainda.</p>}
      </div>
    </>
  );
}
