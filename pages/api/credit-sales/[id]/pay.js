import { requireUserId } from '@/lib/apiAuth';
import {
  payCreditSale,
  CreditSaleAlreadyPaidError,
  InvalidPaymentMethodError,
} from '@/lib/creditSales';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { id } = req.query;
  const { paymentMethod, paidAt } = req.body ?? {};

  try {
    const result = await payCreditSale(userId, id, { paymentMethod, paidAt });
    if (!result) {
      res.status(404).json({ error: 'Venda a prazo não encontrada' });
      return;
    }
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof CreditSaleAlreadyPaidError) {
      res.status(409).json({ error: 'Essa venda a prazo já foi paga' });
      return;
    }
    if (error instanceof InvalidPaymentMethodError) {
      res.status(400).json({ error: 'Forma de pagamento inválida' });
      return;
    }
    throw error;
  }
}
