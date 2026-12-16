import Image from "next/image";

export default function Bloqueado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Image src="/logo-thz.png" alt="THZ - Preparador Físico" width={80} height={80} className="rounded-2xl" />
      <h1 className="thz-title text-3xl">Acesso pausado</h1>
      <p className="text-sub">Seu plano está bloqueado no momento. Fale com o seu treinador para reativar.</p>
      <form action="/auth/sair" method="post">
        <button className="h-11 rounded-full px-5 font-semibold shadow-[inset_0_0_0_1.5px_var(--sub)]">Sair</button>
      </form>
    </main>
  );
}
