export default function Carregando() {
  return (
    <div className="flex animate-pulse flex-col gap-6" role="status" aria-label="Carregando">
      <div className="h-10 w-56 rounded-lg bg-surface" />
      <div className="grid gap-4 sm:grid-cols-3"><div className="h-24 rounded-[20px] bg-surface" /><div className="h-24 rounded-[20px] bg-surface" /><div className="h-24 rounded-[20px] bg-surface" /></div>
      <div className="h-72 rounded-[20px] bg-surface" />
    </div>
  );
}
