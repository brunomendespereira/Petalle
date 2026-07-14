import { parseLocalDate } from '@/lib/dates';

export function getMonthRange(referenceDate) {
  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
  return { start, end };
}

export function filterEntriesByMonth(entries, referenceDate) {
  // entry.date é uma data de calendário ancorada em UTC (lib/dates.js);
  // referenceDate é o mês que o usuário está navegando na tela, um conceito
  // puramente local. Comparar por ano/mês em vez de por intervalo de
  // timestamps evita que um lançamento do primeiro dia do mês seja excluído
  // por causa da diferença entre a meia-noite UTC e a meia-noite local.
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  return entries.filter((entry) => {
    const date = parseLocalDate(entry.date);
    return date.getUTCFullYear() === year && date.getUTCMonth() === month;
  });
}

export function sumByType(entries, type) {
  return entries.filter((entry) => entry.type === type).reduce((sum, entry) => sum + entry.value, 0);
}

export function formatMonthLabel(date) {
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function getLastSixMonths(referenceDate) {
  return Array.from({ length: 6 }, (_, index) => {
    const offset = 5 - index;
    return new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
  });
}

export function buildMonthlyTotals(entries, months) {
  return months.map((month) => {
    const monthEntries = filterEntriesByMonth(entries, month);
    return {
      month,
      entrada: sumByType(monthEntries, 'entrada'),
      saida: sumByType(monthEntries, 'saida'),
    };
  });
}
