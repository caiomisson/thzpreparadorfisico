/** Vídeo do exercício em loop e sem áudio. Aceita link do YouTube, Vimeo ou arquivo de vídeo direto. */
export function infoVideo(url: string | null | undefined) {
  if (!url) return null;
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  if (yt) return { tipo: "youtube" as const, src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&playsinline=1&rel=0` };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { tipo: "vimeo" as const, src: `https://player.vimeo.com/video/${vm[1]}?background=1&muted=1&loop=1&autoplay=1` };
  if (/^https?:\/\//.test(url)) return { tipo: "arquivo" as const, src: url };
  return null;
}

export function VideoLoop({ url, titulo, className = "" }: { url: string | null | undefined; titulo: string; className?: string }) {
  const v = infoVideo(url);
  if (!v) return null;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-[16px] bg-black ${className}`}>
      {v.tipo === "arquivo" ? (
        <video src={v.src} autoPlay muted loop playsInline className="size-full object-cover" aria-label={`Vídeo: ${titulo}`} />
      ) : (
        <iframe src={v.src} title={`Vídeo: ${titulo}`} allow="autoplay; encrypted-media; picture-in-picture" className="size-full border-0" />
      )}
      <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-white">LOOP · MUDO</span>
    </div>
  );
}
