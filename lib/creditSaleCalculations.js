export function computeClientBalance(creditSales, clientId) {
  return creditSales
    .filter((sale) => sale.clientId === clientId && sale.status === 'pendente')
    .reduce((sum, sale) => sum + sale.value, 0);
}
