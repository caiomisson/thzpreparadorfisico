import { AdminSidebar } from "@/components/admin/sidebar";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, perfil } = await requireAdmin();
  const { count } = await supabase.from("alertas").select("id", { count: "exact", head: true })
    .eq("lido", false).eq("urgente", true);
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <AdminSidebar urgentes={count ?? 0} email={perfil.email} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-6 py-8 lg:px-12">{children}</main>
    </div>
  );
}
