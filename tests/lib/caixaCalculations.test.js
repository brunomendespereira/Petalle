import { describe, it, expect } from 'vitest';
import {
  getMonthRange,
  filterEntriesByMonth,
  sumByType,
  getLastSixMonths,
  buildMonthlyTotals,
  formatMonthLabel,
} from '@/lib/caixaCalculations';

describe('getMonthRange', () => {
  it('retorna o primeiro e o último instante do mês', () => {
    const { start, end } = getMonthRange(new Date('2026-07-15T12:00:00'));

    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(6);
    expect(start.getDate()).toBe(1);
    expect(start.getHours()).toBe(0);

    expect(end.getMonth()).toBe(6);
    expect(end.getDate()).toBe(31);
  });
});

describe('filterEntriesByMonth', () => {
  it('mantém só os lançamentos dentro do mês de referência', () => {
    const entries = [
      { id: '1', date: '2026-06-30T23:59:00' },
      { id: '2', date: '2026-07-01T00:00:00' },
      { id: '3', date: '2026-07-15T12:00:00' },
      { id: '4', date: '2026-08-01T00:00:00' },
    ];

    const result = filterEntriesByMonth(entries, new Date('2026-07-10'));

    expect(result.map((e) => e.id)).toEqual(['2', '3']);
  });
});

describe('sumByType', () => {
  it('soma só os valores do tipo informado', () => {
    const entries = [
      { type: 'entrada', value: 50 },
      { type: 'saida', value: 20 },
      { type: 'entrada', value: 30 },
    ];

    expect(sumByType(entries, 'entrada')).toBe(80);
    expect(sumByType(entries, 'saida')).toBe(20);
  });

  it('retorna 0 para lista vazia', () => {
    expect(sumByType([], 'entrada')).toBe(0);
  });
});

describe('getLastSixMonths', () => {
  it('retorna os últimos 6 meses, do mais antigo para o mais recente, incluindo o de referência', () => {
    const months = getLastSixMonths(new Date('2026-07-15'));

    expect(months).toHaveLength(6);
    expect(months[5].getMonth()).toBe(6);
    expect(months[0].getMonth()).toBe(1);
  });
});

describe('formatMonthLabel', () => {
  it('formata como "Mês de Ano" em português, com a inicial maiúscula', () => {
    expect(formatMonthLabel(new Date(2026, 6, 1))).toBe('Julho de 2026');
  });
});

describe('buildMonthlyTotals', () => {
  it('agrupa entradas e saídas por mês', () => {
    const entries = [
      { type: 'entrada', value: 100, date: '2026-06-10' },
      { type: 'saida', value: 40, date: '2026-06-15' },
      { type: 'entrada', value: 50, date: '2026-07-05' },
    ];
    const months = [new Date(2026, 5, 1), new Date(2026, 6, 1)];

    const totals = buildMonthlyTotals(entries, months);

    expect(totals).toEqual([
      { month: months[0], entrada: 100, saida: 40 },
      { month: months[1], entrada: 50, saida: 0 },
    ]);
  });
});
