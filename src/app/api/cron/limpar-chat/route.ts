import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Apaga vídeos e mensagens do chat com mais de 24h.
// Chamada de hora em hora pelo pg_cron do Supabase (ver supabase/migrations/0002_cron_limpeza.sql)
// com o cabeçalho Authorization: Bearer <CRON_SECRET>.
export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const admin = createAdminClient();
  const agora = new Date().toISOString();
  const { data: expiradas, error } = await admin.from("chat_mensagens")
    .select("id,video_path").lt("expira_em", agora).limit(1000);
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });

  const videos = (expiradas ?? []).map((m) => m.video_path).filter(Boolean) as string[];
  if (videos.length) await admin.storage.from("chat-videos").remove(videos);
  const ids = (expiradas ?? []).map((m) => m.id);
  if (ids.length) await admin.from("chat_mensagens").delete().in("id", ids);
  return NextResponse.json({ mensagens: ids.length, videos: videos.length });
}
export const POST = GET;
