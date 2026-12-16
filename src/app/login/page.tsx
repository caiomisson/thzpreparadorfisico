import Image from "next/image";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <Image src="/logo-thz.png" alt="THZ - Preparador Físico" width={96} height={96} className="rounded-3xl" priority />
        <div>
          <h1 className="thz-title text-3xl">Entrar</h1>
          <p className="mt-1 text-sm text-sub">Sem senha: você recebe um código no seu e-mail.</p>
        </div>
      </div>
      <LoginForm />
    </main>
  );
}
