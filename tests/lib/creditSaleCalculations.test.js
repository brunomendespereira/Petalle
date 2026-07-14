import { describe, it, expect } from 'vitest';
import { computeClientBalance, remainingValue } from '@/lib/creditSaleCalculations';

describe('remainingValue', () => {
  it('calcula o restante descontando o que já foi recebido', () => {
    expect(remainingValue({ value: 180, paidValue: 50 })).toBe(130);
  });

  it('tolera registros antigos sem paidValue', () => {
    expect(remainingValue({ value: 80 })).toBe(80);
  });

  it('não sofre com erro de ponto flutuante', () => {
    expect(remainingValue({ value: 0.3, paidValue: 0.1 })).toBe(0.2);
  });
});

describe('computeClientBalance', () => {
  it('soma só as vendas a prazo pendentes do cliente', () => {
    const sales = [
      { clientId: 'c1', status: 'pendente', value: 100 },
      { clientId: 'c1', status: 'paga', value: 50, paidValue: 50 },
      { clientId: 'c2', status: 'pendente', value: 80 },
    ];

    expect(computeClientBalance(sales, 'c1')).toBe(100);
  });

  it('desconta recebimentos parciais do saldo devedor', () => {
    const sales = [
      { clientId: 'c1', status: 'pendente', value: 100, paidValue: 40 },
      { clientId: 'c1', status: 'pendente', value: 80 },
    ];

    expect(computeClientBalance(sales, 'c1')).toBe(140);
  });

  it('retorna 0 quando não há vendas pendentes', () => {
    expect(computeClientBalance([], 'c1')).toBe(0);
  });
});
