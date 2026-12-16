"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, Send, Video, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type MsgView = { id: string; meu: boolean; texto: string | null; video_url: string | null; video_duracao_seg: number | null;
  resumo: string | null; hora: string; expira: string };
type Enviar = (d: { texto: string | null; video_path: string | null; duracao: number | null }) => Promise<{ erro?: string }>;

const MAX = 15;

function duracaoDoVideo(file: File) {
  return new Promise<number>((ok, falha) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); ok(v.duration); };
    v.onerror = () => falha(new Error("vídeo inválido"));
    v.src = URL.createObjectURL(file);
  });
}

export function ChatThread({ msgs, enviar, pastaVideo, permiteVideo, contexto }: {
  msgs: MsgView[]; enviar: Enviar; pastaVideo: string | null; permiteVideo: boolean; contexto?: string | null;
}) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [video, setVideo] = useState<{ file: File; dur: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, start] = useTransition();
  const fim = useRef<HTMLDivElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  useEffect(() => { const t = window.setInterval(() => router.refresh(), 8000); return () => window.clearInterval(t); }, [router]);

  const escolher = async (f: File | undefined) => {
    if (!f) return;
    try {
      const dur = await duracaoDoVideo(f);
      if (dur > MAX + 0.5) { setErro(`O vídeo tem ${Math.round(dur)}s. O limite é ${MAX} segundos — corte antes de enviar.`); setVideo(null); return; }
      setErro(null); setVideo({ file: f, dur });
    } catch { setErro("Não consegui ler esse vídeo. Tente gravar de novo."); }
  };

  const mandar = () => start(async () => {
    setErro(null);
    let path: string | null = null;
    if (video && pastaVideo) {
      const ext = (video.file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
      path = `${pastaVideo}/${crypto.randomUUID()}.${ext}`;
      const { error } = await createClient().storage.from("chat-videos").upload(path, video.file, { contentType: video.file.type || "video/mp4" });
      if (error) { setErro("Falha ao enviar o vídeo. Verifique a conexão e tente de novo."); return; }
    }
    if (!texto.trim() && !path) return;
    const r = await enviar({ texto: texto.trim() || null, video_path: path, duracao: video ? Math.round(video.dur * 10) / 10 : null });
    if (r.erro) { setErro(r.erro); return; }
    setTexto(""); setVideo(null); if (arquivo.current) arquivo.current.value = "";
    router.refresh();
  });

  return (
    <div className="flex flex-col gap-3">
      {contexto && <p className="rounded-[14px] bg-lime-soft px-3 py-2.5 text-[13px] font-semibold text-lime-ink">Contexto: {contexto}</p>}
      <p className="flex items-center justify-center gap-1.5 text-xs text-sub"><Clock size={14} aria-hidden /> Mensagens e vídeos somem 24h após o envio</p>
      <div className="flex flex-col gap-2" aria-live="polite">
        {msgs.length === 0 && <p className="py-6 text-center text-sm text-sub">Nenhuma mensagem nas últimas 24h.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex max-w-[85%] flex-col gap-1 ${m.meu ? "self-end items-end" : "self-start items-start"}`}>
            {m.resumo && <span className="text-[11px] text-sub">{m.resumo}</span>}
            {m.video_url && (
              <video src={m.video_url} controls playsInline preload="metadata" className={`w-60 rounded-[16px] ${m.meu ? "bg-lime" : "bg-raised"} p-1`} />
            )}
            {m.texto && <p className={`whitespace-pre-wrap px-3.5 py-2.5 text-[15px] leading-[21px] ${m.meu ? "rounded-[18px_18px_6px_18px] bg-lime text-on-accent" : "rounded-[18px_18px_18px_6px] bg-raised"}`}>{m.texto}</p>}
            <span className="text-[11px] text-sub">{m.hora} · some {m.expira}</span>
          </div>
        ))}
        <div ref={fim} />
      </div>
      {erro && <p role="alert" className="text-sm font-semibold text-urgent">{erro}</p>}
      {video && (
        <div className="flex items-center gap-2 rounded-[14px] bg-surface p-2.5 text-sm">
          <Video size={18} className="text-lime-ink" aria-hidden /><span className="flex-1 truncate">{video.file.name} · {Math.round(video.dur)}s</span>
          <button type="button" aria-label="Remover vídeo" onClick={() => { setVideo(null); if (arquivo.current) arquivo.current.value = ""; }} className="p-1 text-sub"><X size={16} aria-hidden /></button>
        </div>
      )}
      <div className="sticky flex gap-2 bg-bg py-2" style={{ bottom: "env(safe-area-inset-bottom)" }}>
        {permiteVideo && (<>
          <input ref={arquivo} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => escolher(e.target.files?.[0])} />
          <button type="button" onClick={() => arquivo.current?.click()} aria-label={`Gravar ou escolher vídeo de até ${MAX} segundos`}
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-raised"><Video size={22} aria-hidden /></button>
        </>)}
        <label className="flex flex-1"><span className="sr-only">Mensagem</span>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); mandar(); } }}
            placeholder={permiteVideo ? "Mensagem para o treinador" : "Responder"} maxLength={2000}
            className="h-12 flex-1 rounded-full border border-line bg-surface px-4 text-[15px] outline-none focus:border-lime-ink" /></label>
        <button type="button" onClick={mandar} disabled={enviando || (!texto.trim() && !video)} aria-label="Enviar"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-on-accent disabled:opacity-50"><Send size={20} aria-hidden /></button>
      </div>
      {permiteVideo && <p className="-mt-1 text-center text-xs text-sub">Vídeo de até {MAX} segundos para correção de movimento.</p>}
    </div>
  );
}
