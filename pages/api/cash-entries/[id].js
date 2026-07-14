import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { parseLocalDate } from '@/lib/dates';

async function findOwnedEntry(userId, id) {
  const entry = await db.cashEntry.findUnique({ where: { id } });
  return entry && entry.userId === userId ? entry : null;
}

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const { id } = req.query;
  const entry = await findOwnedEntry(userId, id);
  if (!entry) {
    res.status(404).json({ error: 'Lançamento não encontrado' });
    return;
  }

  if (req.method === 'PUT') {
    const { type, date, value, categoryId, clientId, paymentMethod, description } =
      req.body ?? {};

    const item = await db.cashEntry.update({
      where: { id },
      data: {
        ...(type ? { type } : {}),
        ...(date ? { date: parseLocalDate(date) } : {}),
        ...(value !== undefined ? { value } : {}),
        ...(categoryId !== undefined ? { categoryId: categoryId || null } : {}),
        ...(clientId !== undefined ? { clientId: clientId || null } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
      },
    });
    res.status(200).json({ item });
    return;
  }

  if (req.method === 'DELETE') {
    // Guard explícito: a FK agora vive no próprio CashEntry (creditSaleId),
    // então o banco não impede mais esta exclusão sozinho — e apagar um
    // recebimento sem abater o paidValue da venda corromperia o restante.
    if (entry.creditSaleId) {
      res.status(409).json({
        error: 'Não é possível excluir um lançamento gerado pelo pagamento de uma venda a prazo',
      });
      return;
    }

    await db.cashEntry.delete({ where: { id } });
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
