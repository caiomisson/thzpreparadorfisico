// Aparece na hora do toque enquanto a página busca os dados
export default function Carregando() {
  return (
    <div className="flex animate-pulse flex-col gap-5" role="status" aria-label="Carregando">
      <div className="h-9 w-40 rounded-lg bg-surface" />
      <div className="h-28 rounded-[20px] bg-surface" />
      <div className="h-20 rounded-[20px] bg-surface" />
      <div className="h-20 rounded-[20px] bg-surface" />
    </div>
  );
}
