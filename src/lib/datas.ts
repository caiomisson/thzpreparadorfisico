const TZ = "America/Sao_Paulo";

/** Data de hoje (AAAA-MM-DD) no fuso de Brasília */
export function hoje() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function diasAte(data: string) {
  const a = new Date(hoje() + "T00:00:00Z").getTime();
  const b = new Date(data + "T00:00:00Z").getTime();
  return Math.round((b - a) / 86400000);
}

export function dataLonga(data: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(data + "T00:00:00Z"));
}

export function semanaDe(data: string) {
  const d = new Date(data + "T00:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7; // segunda = 0
  const seg = new Date(d.getTime() - dow * 86400000);
  return Array.from({ length: 7 }, (_, i) => new Date(seg.getTime() + i * 86400000).toISOString().slice(0, 10));
}
