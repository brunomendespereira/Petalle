// Comparações de dinheiro sempre em centavos inteiros — soma de floats
// (ex.: 0.1 + 0.2) nunca deve decidir se uma venda quitou ou não.
export function toCents(value) {
  return Math.round(value * 100);
}

export function remainingValue(sale) {
  // paidValue ?? 0: tolera registros locais antigos, criados antes do campo.
  return (toCents(sale.value) - toCents(sale.paidValue ?? 0)) / 100;
}

export function computeClientBalance(creditSales, clientId) {
  return (
    creditSales
      .filter((sale) => sale.clientId === clientId && sale.status === 'pendente')
      .reduce((sum, sale) => sum + toCents(remainingValue(sale)), 0) / 100
  );
}
