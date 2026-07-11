import { describe, it, expect } from 'vitest';
import { computeClientBalance } from '@/lib/creditSaleCalculations';

describe('computeClientBalance', () => {
  it('soma só as vendas a prazo pendentes do cliente', () => {
    const sales = [
      { clientId: 'c1', status: 'pendente', value: 100 },
      { clientId: 'c1', status: 'paga', value: 50 },
      { clientId: 'c2', status: 'pendente', value: 80 },
    ];

    expect(computeClientBalance(sales, 'c1')).toBe(100);
  });

  it('retorna 0 quando não há vendas pendentes', () => {
    expect(computeClientBalance([], 'c1')).toBe(0);
  });
});
