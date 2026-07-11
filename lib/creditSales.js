import db from '@/lib/db';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import { parseLocalDate } from '@/lib/dates';

export class CreditSaleAlreadyPaidError extends Error {}
export class InvalidPaymentMethodError extends Error {}

// Regra central do app (spec §4): marcar uma venda a prazo como paga cria
// automaticamente um cash_entry de entrada — nunca o contrário. Ver seção
// "Regra de negócio central" no CLAUDE.md.
export async function payCreditSale(userId, saleId, { paymentMethod, paidAt }) {
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new InvalidPaymentMethodError();
  }

  const sale = await db.creditSale.findUnique({ where: { id: saleId } });
  if (!sale || sale.userId !== userId) return null;
  if (sale.status === 'paga') {
    throw new CreditSaleAlreadyPaidError();
  }

  const paymentDate = paidAt ? parseLocalDate(paidAt) : new Date();

  return db.$transaction(async (tx) => {
    const cashEntry = await tx.cashEntry.create({
      data: {
        userId,
        type: 'entrada',
        date: paymentDate,
        value: sale.value,
        categoryId: sale.categoryId,
        clientId: sale.clientId,
        paymentMethod,
        description: sale.description,
      },
    });

    const creditSale = await tx.creditSale.update({
      where: { id: saleId },
      data: { status: 'paga', paidAt: paymentDate, paymentMethod, cashEntryId: cashEntry.id },
    });

    return { creditSale, cashEntry };
  });
}
