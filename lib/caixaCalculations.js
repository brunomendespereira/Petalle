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
  const { start, end } = getMonthRange(referenceDate);
  return entries.filter((entry) => {
    const date = parseLocalDate(entry.date);
    return date >= start && date <= end;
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
