import db from '@/lib/db';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import { parseLocalDate } from '@/lib/dates';
import { toCents, remainingValue } from '@/lib/creditSaleCalculations';

export class CreditSaleAlreadyPaidError extends Error {}
export class InvalidPaymentMethodError extends Error {}
export class InvalidAmountError extends Error {}

// Regra central do app (spec §4): registrar um recebimento de venda a prazo
// cria automaticamente um cash_entry de entrada — nunca o contrário. Ver seção
// "Regra de negócio central" no CLAUDE.md. Uma venda aceita vários
// recebimentos parciais e só vira `paga` quando o acumulado alcança o valor.
export async function payCreditSale(userId, saleId, { paymentMethod, paidAt, amount }) {
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new InvalidPaymentMethodError();
  }

  const sale = await db.creditSale.findUnique({ where: { id: saleId } });
  if (!sale || sale.userId !== userId) return null;
  if (sale.status === 'paga') {
    throw new CreditSaleAlreadyPaidError();
  }

  const remaining = remainingValue(sale);
  // amount ausente = quitação do restante (compatível com o payload antigo).
  const received = amount ?? remaining;
  if (
    typeof received !== 'number' ||
    !Number.isFinite(received) ||
    received <= 0 ||
    toCents(received) > toCents(remaining)
  ) {
    throw new InvalidAmountError();
  }

  const paymentDate = paidAt ? parseLocalDate(paidAt) : new Date();
  const paidValue = (toCents(sale.paidValue) + toCents(received)) / 100;
  const settled = toCents(paidValue) >= toCents(sale.value);

  return db.$transaction(async (tx) => {
    const cashEntry = await tx.cashEntry.create({
      data: {
        userId,
        type: 'entrada',
        date: paymentDate,
        value: received,
        categoryId: sale.categoryId,
        clientId: sale.clientId,
        paymentMethod,
        description: sale.description,
        creditSaleId: saleId,
      },
    });

    const creditSale = await tx.creditSale.update({
      where: { id: saleId },
      data: { paidValue, ...(settled ? { status: 'paga', paidAt: paymentDate } : {}) },
    });

    return { creditSale, cashEntry };
  });
}
