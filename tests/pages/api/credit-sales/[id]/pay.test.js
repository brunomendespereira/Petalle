// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/credit-sales/[id]/pay';
import { mockReq, mockRes } from '../../../../helpers/mockReqRes';

let user;
let client;
let category;
let sale;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
  category = await db.category.create({ data: { userId: user.id, name: 'Manicure', type: 'entrada' } });
  sale = await db.creditSale.create({
    data: {
      userId: user.id,
      clientId: client.id,
      categoryId: category.id,
      description: 'Pacote unhas em gel',
      value: 180,
      dueDate: new Date(),
    },
  });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
  await db.cashEntry.deleteMany();
  await db.category.deleteMany();
  await db.client.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({
    cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) },
    query: { id: sale.id },
    ...overrides,
  });
}

describe('POST /api/credit-sales/[id]/pay', () => {
  it('cria o lançamento de entrada e vincula a venda paga a ele', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { paymentMethod: 'Pix', paidAt: '2026-07-10' },
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.creditSale.status).toBe('paga');
    expect(res.body.cashEntry).toMatchObject({
      type: 'entrada',
      value: 180,
      paymentMethod: 'Pix',
      clientId: client.id,
      categoryId: category.id,
    });
    expect(res.body.creditSale.cashEntryId).toBe(res.body.cashEntry.id);

    const updatedSale = await db.creditSale.findUnique({ where: { id: sale.id } });
    expect(updatedSale.cashEntryId).toBe(res.body.cashEntry.id);
  });

  it('rejeita pagar uma venda já paga', async () => {
    await handler(
      authedReq({ method: 'POST', body: { paymentMethod: 'Pix', paidAt: '2026-07-10' } }),
      mockRes()
    );

    const res = mockRes();
    await handler(
      authedReq({ method: 'POST', body: { paymentMethod: 'Dinheiro', paidAt: '2026-07-11' } }),
      res
    );

    expect(res.statusCode).toBe(409);
  });

  it('rejeita sem forma de pagamento', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'POST', body: { paidAt: '2026-07-10' } }), res);
    expect(res.statusCode).toBe(400);
  });
});
