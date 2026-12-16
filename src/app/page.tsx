import { redirect } from "next/navigation";
import { getSessao } from "@/lib/auth";

export default async function Home() {
  const { perfil } = await getSessao();
  if (!perfil) redirect("/login");
  redirect(perfil.role === "admin" ? "/admin" : "/inicio");
}
