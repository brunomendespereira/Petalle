import { describe, it, expect } from 'vitest';
import { parseLocalDate, isSameLocalDay } from '@/lib/dates';

describe('parseLocalDate', () => {
  it('interpreta "YYYY-MM-DD" como meia-noite no fuso horário local, não UTC', () => {
    const date = parseLocalDate('2026-07-10');

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(6);
    expect(date.getDate()).toBe(10);
    expect(date.getHours()).toBe(0);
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
});
