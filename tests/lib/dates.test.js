import { describe, it, expect } from 'vitest';
import { parseLocalDate, isSameLocalDay } from '@/lib/dates';

describe('parseLocalDate', () => {
  it('interpreta "YYYY-MM-DD" como meia-noite UTC (data de calendário, sem fuso)', () => {
    const date = parseLocalDate('2026-07-10');

    expect(date.getUTCFullYear()).toBe(2026);
    expect(date.getUTCMonth()).toBe(6);
    expect(date.getUTCDate()).toBe(10);
    expect(date.getUTCHours()).toBe(0);
  });

  it('o round-trip é o mesmo instante UTC independente do fuso da máquina', () => {
    // Esta é a prova direta do bug relatado: uma data de calendário
    // ("YYYY-MM-DD") persistida pelo servidor precisa virar sempre o
    // mesmo instante UTC, não importa em que fuso o processo roda —
    // senão o cliente recalcula um dia diferente ao reconstruir a data.
    const date = parseLocalDate('2026-07-11');
    expect(date.toISOString()).toBe('2026-07-11T00:00:00.000Z');
  });

  it('repassa datas com horário completo para o Date nativo', () => {
    const date = parseLocalDate('2026-07-10T15:30:00.000Z');
    expect(date.toISOString()).toBe('2026-07-10T15:30:00.000Z');
  });

  it('retorna o próprio objeto quando já é um Date', () => {
    const original = new Date();
    expect(parseLocalDate(original)).toBe(original);
  });
});

describe('isSameLocalDay', () => {
  it('é verdadeiro para o mesmo dia em horários diferentes', () => {
    expect(isSameLocalDay('2026-07-10', new Date(2026, 6, 10, 23, 0))).toBe(true);
  });

  it('é falso para dias diferentes', () => {
    expect(isSameLocalDay('2026-07-10', new Date(2026, 6, 11))).toBe(false);
  });

  it('funciona também com uma data de calendário vinda como ISO completo (pós-sync)', () => {
    expect(isSameLocalDay('2026-07-10T00:00:00.000Z', new Date(2026, 6, 10, 8, 0))).toBe(true);
    expect(isSameLocalDay('2026-07-10T00:00:00.000Z', new Date(2026, 6, 11, 8, 0))).toBe(false);
  });
});
