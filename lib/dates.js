// Campos como cash_entries.date e credit_sales.dueDate/paidAt são datas de
// calendário puras — sem hora, sem significado de fuso horário. Este código
// roda tanto no servidor (para persistir) quanto no cliente (para exibir o
// registro otimista antes do sync), e servidor/cliente quase sempre estão em
// fusos diferentes (ex.: servidor em UTC, navegador em UTC-3). Se ancorássemos
// em "meia-noite local da máquina", o mesmo "2026-07-11" viraria pontos no
// tempo diferentes em cada lado, e o dia se perderia no round-trip. Por isso
// ancoramos sempre em meia-noite UTC: um "YYYY-MM-DD" mapeia sempre para o
// mesmo instante, não importa onde o código roda. Quem lê essas datas de
// volta (exibição, comparação) precisa usar getters UTC — ver isSameLocalDay
// abaixo e os usos de toLocaleDateString(..., { timeZone: 'UTC' }).
export function parseLocalDate(input) {
  if (input instanceof Date) return input;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  }

  return new Date(input);
}

// Assimétrico de propósito: `calendarDateValue` é sempre um campo de
// calendário (lido via UTC, ver parseLocalDate acima); `referenceDate` é
// sempre o instante "agora" (`new Date()`), lido via getters locais — "hoje"
// é o hoje do fuso do usuário, não o hoje em UTC.
export function isSameLocalDay(calendarDateValue, referenceDate) {
  const date = parseLocalDate(calendarDateValue);
  return (
    date.getUTCFullYear() === referenceDate.getFullYear() &&
    date.getUTCMonth() === referenceDate.getMonth() &&
    date.getUTCDate() === referenceDate.getDate()
  );
}
