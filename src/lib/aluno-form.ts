const MODS = ["musculacao", "corrida", "mobilidade"];
const GRAFS = ["consistencia", "peso", "atividade", "forca_carga_total", "forca_prs", "corrida_km", "corrida_pace", "corrida_prs"];

/** Lê e valida os campos do formulário de aluno (novo e editar). */
export function lerAluno(f: FormData) {
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const num = (k: string) => { const v = Number(s(k).replace(",", ".")); return s(k) !== "" && Number.isFinite(v) ? v : null; };
  const email = s("email").toLowerCase();
  const nome = s("nome");
  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Preencha nome e um e-mail válido." } as const;
  const modalidades = f.getAll("modalidades").map(String).filter((m) => MODS.includes(m));
  if (modalidades.length === 0) return { erro: "Escolha ao menos uma modalidade." } as const;
  const valor = num("valor") ?? 0;
  if (valor < 0) return { erro: "O valor do plano não pode ser negativo." } as const;
  const altura = num("altura");
  return {
    dados: {
      nome, email, modalidades,
      graficos: f.getAll("graficos").map(String).filter((g) => GRAFS.includes(g)),
      data_nascimento: s("nascimento") || null,
      altura_cm: altura ? (altura < 3 ? Math.round(altura * 1000) / 10 : altura) : null,
      lesoes_restricoes: s("lesoes") || null,
    },
    peso: num("peso"),
    plano: { plano_nome: s("plano") || (valor === 0 ? "Gratuito" : "Plano"), valor, vencimento: s("vencimento") || null },
  } as const;
}
