"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartLine, Dumbbell, House, MessageCircle, User } from "lucide-react";

const ABAS = [
  { href: "/inicio", label: "Home", Icon: House },
  { href: "/treinos", label: "Treinos", Icon: Dumbbell },
  { href: "/progresso", label: "Progresso", Icon: ChartLine },
  { href: "/perfil", label: "Perfil", Icon: User },
];

export function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/chat")) return null;
  return (
    <>
      <Link href="/chat" aria-label="Chat com o treinador"
        className="fixed right-6 z-20 flex size-14 items-center justify-center rounded-full bg-lime text-on-accent shadow-fab"
        style={{ bottom: "calc(100px + env(safe-area-inset-bottom))" }}>
        <MessageCircle size={24} aria-hidden />
      </Link>
      <nav aria-label="Navegação principal"
        className="fixed inset-x-4 z-20 mx-auto grid h-[68px] max-w-md grid-cols-4 gap-1 rounded-[28px] bg-surface p-2 shadow-nav"
        style={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}>
        {ABAS.map(({ href, label, Icon }) => {
          const ativa = path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={ativa ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold ${
                ativa ? "bg-lime-soft text-lime-ink" : "text-sub"}`}>
              <Icon size={22} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
