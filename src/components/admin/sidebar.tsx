"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ClipboardList, MessageCircle, CreditCard, Film, LogOut, Users, Wallet } from "lucide-react";

const ITENS = [
  { href: "/admin", label: "Alunos", Icon: Users, exato: true },
  { href: "/admin/planos", label: "Planos", Icon: CreditCard },
  { href: "/admin/prescricao", label: "Prescrição/Treinos", Icon: ClipboardList },
  { href: "/admin/exercicios", label: "Exercícios/Vídeos", Icon: Film },
  { href: "/admin/financas", label: "Finanças", Icon: Wallet },
  { href: "/admin/chat", label: "Chat", Icon: MessageCircle },
  { href: "/admin/alertas", label: "Alertas", Icon: Bell },
];

export function AdminSidebar({ urgentes, email }: { urgentes: number; email: string }) {
  const path = usePathname();
  return (
    <aside className="flex w-full flex-col gap-1 bg-surface px-3 py-6 lg:min-h-dvh lg:w-60 lg:shrink-0">
      <div className="flex items-center gap-2.5 px-2 pb-5">
        <Image src="/logo-thz.png" alt="THZ - Preparador Físico" width={40} height={40} className="rounded-[10px]" />
        <div>
          <p className="thz-title text-xl leading-[22px]">THZ</p>
          <p className="text-xs text-sub">Painel do treinador</p>
        </div>
      </div>
      <nav aria-label="Seções do painel" className="flex flex-wrap gap-1 lg:flex-col">
        {ITENS.map(({ href, label, Icon, exato }) => {
          const ativo = exato ? path === href || path.startsWith("/admin/alunos") : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={ativo ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-[14px] px-3 text-sm font-medium ${
                ativo ? "bg-lime-soft text-lime-ink" : "text-sub hover:bg-raised"}`}>
              <Icon size={20} aria-hidden />
              <span>{label}</span>
              {label === "Alertas" && urgentes > 0 && (
                <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-urgent px-1.5 text-xs font-bold text-on-urgent">
                  {urgentes}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden px-3 pt-4 text-xs text-sub lg:block">{email}</div>
      <form action="/auth/sair" method="post" className="px-1 lg:pt-2">
        <button className="flex h-10 items-center gap-2 rounded-[14px] px-2 text-sm text-sub hover:bg-raised">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </form>
    </aside>
  );
}
