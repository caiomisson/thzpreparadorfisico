import Image from "next/image";

export default function Configuracao() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Image src="/logo-thz.png" alt="THZ - Preparador Físico" width={88} height={88} className="rounded-2xl" />
      <h1 className="thz-title text-3xl">Quase lá</h1>
      <p className="text-sub">
        O site está no ar, mas ainda falta conectar o banco de dados (Supabase). Configure as variáveis
        de ambiente na Vercel e faça um novo deploy.
      </p>
    </main>
  );
}
