import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import { parseLocalDate } from '@/lib/dates';
import { createIdempotent } from '@/lib/idempotentCreate';

async function validateOwnership(userId, { categoryId, clientId }) {
  if (categoryId) {
    const category = await db.category.findUnique({ where: { id: categoryId } });
    if (!category || category.userId !== userId) return false;
  }
  if (clientId) {
    const client = await db.client.findUnique({ where: { id: clientId } });
    if (!client || client.userId !== userId) return false;
  }
  return true;
}

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method === 'GET') {
    const { since } = req.query ?? {};
    const items = await db.cashEntry.findMany({
      where: { userId, ...(since ? { updatedAt: { gt: new Date(since) } } : {}) },
      orderBy: { updatedAt: 'asc' },
    });
    res.status(200).json({ items });
    return;
  }

  if (req.method === 'POST') {
    const { type, date, value, categoryId, clientId, paymentMethod, description, clientGeneratedId } =
      req.body ?? {};

    if (
      !['entrada', 'saida'].includes(type) ||
      !date ||
      typeof value !== 'number' ||
      !PAYMENT_METHODS.includes(paymentMethod)
    ) {
      res.status(400).json({ error: 'Tipo, data, valor e forma de pagamento são obrigatórios' });
      return;
    }

    if (!(await validateOwnership(userId, { categoryId, clientId }))) {
      res.status(400).json({ error: 'Categoria ou cliente inválido' });
      return;
    }

    const { item, created } = await createIdempotent(db.cashEntry, {
      userId,
      clientGeneratedId,
      data: {
        userId,
        type,
        date: parseLocalDate(date),
        value,
        categoryId: categoryId || null,
        clientId: clientId || null,
        paymentMethod,
        description: description || null,
      },
    });
    res.status(created ? 201 : 200).json({ item });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
