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
    // Formatos reais de entry.date: "YYYY-MM-DD" (registro otimista, antes do
    // sync) ou ISO UTC completo (depois do pull do servidor) — nunca um
    // datetime local ingênuo, que não corresponde a nenhum dado real do app.
    const entries = [
      { id: '1', date: '2026-06-30' },
      { id: '2', date: '2026-07-01' },
      { id: '3', date: '2026-07-15' },
      { id: '4', date: '2026-08-01' },
    ];

    const result = filterEntriesByMonth(entries, new Date('2026-07-10'));

    expect(result.map((e) => e.id)).toEqual(['2', '3']);
  });

  it('não perde um lançamento do primeiro dia do mês por causa da âncora UTC', () => {
    // Regressão do bug real: entry.date fica ancorado em meia-noite UTC
    // (lib/dates.js). Comparar isso contra um intervalo de mês construído
    // com limites LOCAIS (ex.: "01/07 00:00 local") empurra um lançamento
    // do dia 1 para fora do mês em fusos negativos, porque a meia-noite UTC
    // é anterior à meia-noite local do mesmo dia.
    const entries = [{ id: 'first-day', date: '2026-07-01' }];

    const result = filterEntriesByMonth(entries, new Date(2026, 6, 15));

    expect(result.map((e) => e.id)).toEqual(['first-day']);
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
