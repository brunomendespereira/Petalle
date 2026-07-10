// new Date("YYYY-MM-DD") nativo interpreta a string como meia-noite UTC,
// o que desloca a data em um dia para fusos negativos (ex: Brasil,
// UTC-3) — um "2026-07-10" digitado num <input type="date"> vira
// 2026-07-09 na tela. Datas só-com-dia são tratadas como meia-noite local;
// datas com horário completo (ISO) são repassadas ao Date nativo.
export function parseLocalDate(input) {
  if (input instanceof Date) return input;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  return new Date(input);
}

export function isSameLocalDay(a, b) {
  const dateA = parseLocalDate(a);
  const dateB = parseLocalDate(b);
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}
