// Calendário com semanas de domingo a sábado.
export const addDias = (d: string, n: number) =>
  new Date(new Date(d + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);

export const diaSemana = (d: string) => new Date(d + "T00:00:00Z").getUTCDay(); // 0 = domingo

/** Domingo da semana que contém a data */
export const domingoDe = (d: string) => addDias(d, -diaSemana(d));

/** Número da semana no ano com semanas de domingo a sábado; a semana 1 contém 1º de janeiro. */
export function semanaDoAno(d: string) {
  const dom = domingoDe(d);
  const sab = addDias(dom, 6);
  const ano = Number(sab.slice(0, 4)); // a semana pertence ao ano do sábado se ela contém 1º/jan
  const inicioAno = `${ano}-01-01`;
  const semana1 = domingoDe(inicioAno);
  return Math.round((Date.parse(dom) - Date.parse(semana1)) / (7 * 86400000)) + 1;
}

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
