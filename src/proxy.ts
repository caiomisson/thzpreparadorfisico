import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseNaoConfigurado } from "@/lib/env";

const PUBLICAS = ["/login", "/auth", "/configuracao", "/api/cron", "/api/calendario"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (supabaseNaoConfigurado) {
    if (pathname.startsWith("/configuracao")) return NextResponse.next();
    return NextResponse.redirect(new URL("/configuracao", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Renova a sessão e descobre se há usuário logado
  const { data } = await supabase.auth.getClaims();
  const logado = !!data?.claims?.sub;
  const publica = PUBLICAS.some((p) => pathname.startsWith(p));

  if (!logado && !publica) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon|apple-icon|logo-thz.png|icon-.*\\.png|manifest.webmanifest|sw.js).*)"],
};
