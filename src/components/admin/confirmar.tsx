"use client";
/** Botão de envio que pede confirmação antes. */
export function BotaoConfirmar({ mensagem, children, className }: { mensagem: string; children: React.ReactNode; className?: string }) {
  return <button className={className} onClick={(e) => { if (!confirm(mensagem)) e.preventDefault(); }}>{children}</button>;
}
