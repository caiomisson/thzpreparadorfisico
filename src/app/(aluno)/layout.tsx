import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { requireAluno } from "@/lib/auth";

export default async function AlunoLayout({ children }: { children: React.ReactNode }) {
  const { supabase, perfil } = await requireAluno();
  const { data: bloqueado } = await supabase.rpc("plano_bloqueado", { p_aluno: perfil.id });
  if (bloqueado) redirect("/bloqueado");
  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <main className="flex flex-col gap-5 px-4 pt-6" style={{ paddingBottom: "calc(180px + env(safe-area-inset-bottom))" }}>
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
