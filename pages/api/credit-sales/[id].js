import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { parseLocalDate } from '@/lib/dates';

async function findOwnedSale(userId, id) {
  const sale = await db.creditSale.findUnique({ where: { id } });
  return sale && sale.userId === userId ? sale : null;
}

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const { id } = req.query;
  const sale = await findOwnedSale(userId, id);
  if (!sale) {
    res.status(404).json({ error: 'Venda a prazo não encontrada' });
    return;
  }

  if (req.method === 'PUT') {
    const { description, value, dueDate } = req.body ?? {};
    const item = await db.creditSale.update({
      where: { id },
      data: {
        ...(description ? { description } : {}),
        ...(value !== undefined ? { value } : {}),
        ...(dueDate ? { dueDate: parseLocalDate(dueDate) } : {}),
      },
    });
    res.status(200).json({ item });
    return;
  }

  if (req.method === 'DELETE') {
    if (sale.status === 'paga') {
      res.status(409).json({ error: 'Não é possível excluir uma venda a prazo já paga' });
      return;
    }
    if (sale.paidValue > 0) {
      res
        .status(409)
        .json({ error: 'Não é possível excluir uma venda a prazo com recebimentos registrados' });
      return;
    }

    await db.creditSale.delete({ where: { id } });
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
