import Link from "next/link";
import { Video } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle } from "@/components/admin/ui";

export default async function Conversas() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("chat_mensagens")
    .select("aluno_id,autor_id,texto,video_path,created_at,profiles!chat_mensagens_aluno_id_fkey(nome,email)")
    .gt("expira_em", new Date().toISOString()).order("created_at", { ascending: false });
  type Linha = NonNullable<typeof data>[number];
  const por = new Map<string, { ult: Linha; n: number; aguardando: boolean }>();
  for (const m of data ?? []) {
    const c = por.get(m.aluno_id);
    if (!c) por.set(m.aluno_id, { ult: m, n: 1, aguardando: m.autor_id === m.aluno_id });
    else c.n++;
  }
  const hora = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  const nomeDe = (p: unknown) => { const x = (Array.isArray(p) ? p[0] : p) as { nome?: string; email?: string } | null; return x?.nome || x?.email || "Aluno"; };

  return (
    <>
      <AdminTitle>Chat</AdminTitle>
      <p className="-mt-2 text-sm text-sub">Conversas das últimas 24h. Mensagens e vídeos somem 24h após o envio.</p>
      {por.size === 0 ? <p className="rounded-[20px] bg-surface p-6 text-sub">Nenhuma conversa nas últimas 24h.</p> : (
        <ul className="flex flex-col gap-2">
          {[...por.entries()].map(([id, c]) => (
            <li key={id}>
              <Link href={`/admin/chat/${id}`} className="flex items-center gap-4 rounded-[18px] bg-surface p-4 hover:bg-raised">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{nomeDe(c.ult.profiles)}</p>
                  <p className="flex items-center gap-1.5 truncate text-sm text-sub">
                    {c.ult.video_path && <Video size={14} aria-hidden />}{c.ult.autor_id === id ? "" : "Você: "}{c.ult.texto ?? "Vídeo"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-sub">
                  <span>{hora.format(new Date(c.ult.created_at))}</span>
                  {c.aguardando && <span className="rounded-full bg-lime px-2 py-0.5 font-bold text-on-accent">Aguardando resposta</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
