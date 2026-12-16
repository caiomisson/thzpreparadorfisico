export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** true quando as variáveis do Supabase ainda não foram configuradas na Vercel */
export const supabaseNaoConfigurado = !SUPABASE_URL || !SUPABASE_ANON_KEY;
