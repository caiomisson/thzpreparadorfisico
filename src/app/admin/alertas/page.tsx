import Link from "next/link";
import { Clock, Lock, TriangleExclamationPoint, Video } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";
import { marcarLido } from "./actions";

const ICONE = {
  checkin_baixo: { Icon: TriangleExclamationPoint, cls: "text-urgent", tag: "Reavaliar hoje" },
  video_chat: { Icon: Video, cls: "text-lime-ink", tag: "Vídeo" },
  plano_a_vencer: { Icon: Clock, cls: "text-warning", tag: "A vencer" },
  plano_vencido: { Icon: Lock, cls: "text-urgent", tag: "Vencido" },
} as const;
const FILTROS = [
  { id: "todos", label: "Todos" }, { id: "urgentes", label: "Urgentes" }, { id: "reavaliar", label: "Reavaliar hoje" },
];

export default async function Alertas({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { supabase } = await requireAdmin();
  const f = (await searchParams).f ?? "todos";
  let q = supabase.from("alertas").select("*").eq("lido", false).order("created_at", { ascending: false }).limit(100);
  if (f === "urgentes") q = q.eq("urgente", true);
  if (f === "reavaliar") q = q.eq("reavaliar_hoje", true);
  const { data: alertas } = await q;

  return (
    <>
      <AdminTitle>Central de Alertas</AdminTitle>
      <nav aria-label="Filtros" className="flex flex-wrap gap-2">
        {FILTROS.map((x) => (
          <Link key={x.id} href={`/admin/alertas?f=${x.id}`} aria-current={f === x.id ? "page" : undefined}
            className={`flex h-9 items-center rounded-full px-3.5 text-[13px] font-semibold ${f === x.id ? "bg-lime text-on-accent" : "bg-surface text-sub"}`}>
            {x.label}
          </Link>
        ))}
      </nav>
      <div className="overflow-hidden rounded-[20px] bg-surface">
        {(alertas ?? []).length === 0 && <p className="p-5 text-sm text-sub">Nenhum alerta pendente.</p>}
        {(alertas ?? []).map((a) => {
          const i = ICONE[a.tipo as keyof typeof ICONE];
          return (
            <div key={a.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 border-b border-line px-5 py-4">
              <span className={`flex size-11 items-center justify-center rounded-full bg-raised ${i.cls}`}><i.Icon size={20} aria-hidden /></span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2"><b>{a.titulo}</b><span className={`text-xs font-semibold ${i.cls}`}>● {i.tag}</span></p>
                <p className="text-sm text-sub">{a.detalhe}</p>
                {a.tipo === "video_chat" && <Link href={`/admin/chat/${a.aluno_id}`} className="text-sm font-semibold text-lime-ink">Abrir conversa</Link>}
              </div>
              <form action={marcarLido}><input type="hidden" name="id" value={a.id} />
                <button className="h-10 rounded-full bg-raised px-4 text-sm font-semibold">Marcar como visto</button></form>
            </div>
          );
        })}
      </div>
    </>
  );
}
