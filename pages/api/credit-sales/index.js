import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { parseLocalDate } from '@/lib/dates';
import { createIdempotent } from '@/lib/idempotentCreate';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method === 'GET') {
    const { since } = req.query ?? {};
    const items = await db.creditSale.findMany({
      where: { userId, ...(since ? { updatedAt: { gt: new Date(since) } } : {}) },
      orderBy: { updatedAt: 'asc' },
    });
    res.status(200).json({ items });
    return;
  }

  if (req.method === 'POST') {
    const { clientId, categoryId, description, value, dueDate, clientGeneratedId } = req.body ?? {};

    if (!clientId || !description || typeof value !== 'number' || !dueDate) {
      res.status(400).json({ error: 'Cliente, descrição, valor e vencimento são obrigatórios' });
      return;
    }

    const client = await db.client.findUnique({ where: { id: clientId } });
    if (!client || client.userId !== userId) {
      res.status(400).json({ error: 'Cliente inválido' });
      return;
    }

    if (categoryId) {
      const category = await db.category.findUnique({ where: { id: categoryId } });
      // Venda a prazo é sempre receita, então só aceita categoria de entrada.
      if (!category || category.userId !== userId || category.type !== 'entrada') {
        res.status(400).json({ error: 'Categoria inválida' });
        return;
      }
    }

    const { item, created } = await createIdempotent(db.creditSale, {
      userId,
      clientGeneratedId,
      data: {
        userId,
        clientId,
        categoryId: categoryId || null,
        description,
        value,
        dueDate: parseLocalDate(dueDate),
      },
    });
    res.status(created ? 201 : 200).json({ item });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
