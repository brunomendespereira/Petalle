import { describe, it, expect } from 'vitest';
import { formatMoney } from '@/lib/money';

describe('formatMoney', () => {
  it('formata em reais com duas casas decimais', () => {
    expect(formatMoney(45)).toBe('R$ 45,00');
  });

  it('formata negativos com o sinal', () => {
    expect(formatMoney(-10.5)).toBe('-R$ 10,50');
  });
});
