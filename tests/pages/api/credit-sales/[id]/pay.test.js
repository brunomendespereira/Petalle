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
  await db.cashEntry.deleteMany();
  await db.creditSale.deleteMany();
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
  it('sem amount, quita o restante e vincula o lançamento à venda', async () => {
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
    expect(res.body.creditSale.paidValue).toBe(180);
    expect(res.body.creditSale.paidAt).toBeTruthy();
    expect(res.body.cashEntry).toMatchObject({
      type: 'entrada',
      value: 180,
      paymentMethod: 'Pix',
      clientId: client.id,
      categoryId: category.id,
      creditSaleId: sale.id,
    });
  });

  it('recebe um valor parcial e mantém a venda pendente com o restante', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { paymentMethod: 'Pix', paidAt: '2026-07-10', amount: 50 },
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.creditSale.status).toBe('pendente');
    expect(res.body.creditSale.paidValue).toBe(50);
    expect(res.body.creditSale.paidAt).toBeNull();
    expect(res.body.cashEntry).toMatchObject({ value: 50, creditSaleId: sale.id });
  });

  it('quita a venda em múltiplos recebimentos parciais', async () => {
    await handler(
      authedReq({ method: 'POST', body: { paymentMethod: 'Pix', paidAt: '2026-07-10', amount: 100 } }),
      mockRes()
    );

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { paymentMethod: 'Dinheiro', paidAt: '2026-07-12', amount: 80 },
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.creditSale.status).toBe('paga');
    expect(res.body.creditSale.paidValue).toBe(180);

    const entries = await db.cashEntry.findMany({ where: { creditSaleId: sale.id } });
    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.value).sort((a, b) => a - b)).toEqual([80, 100]);
  });

  it('quita corretamente valores com centavos (sem erro de float)', async () => {
    const centsSale = await db.creditSale.create({
      data: {
        userId: user.id,
        clientId: client.id,
        description: 'Esmaltação',
        value: 0.3,
        dueDate: new Date(),
      },
    });

    await handler(
      authedReq({
        method: 'POST',
        query: { id: centsSale.id },
        body: { paymentMethod: 'Pix', paidAt: '2026-07-10', amount: 0.1 },
      }),
      mockRes()
    );

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        query: { id: centsSale.id },
        body: { paymentMethod: 'Pix', paidAt: '2026-07-11', amount: 0.2 },
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.creditSale.status).toBe('paga');
  });

  it('rejeita amount maior que o restante', async () => {
    const res = mockRes();
    await handler(
      authedReq({ method: 'POST', body: { paymentMethod: 'Pix', paidAt: '2026-07-10', amount: 200 } }),
      res
    );

    expect(res.statusCode).toBe(400);
    expect(await db.cashEntry.count()).toBe(0);
  });

  it('rejeita amount zero ou negativo', async () => {
    for (const amount of [0, -10]) {
      const res = mockRes();
      await handler(
        authedReq({ method: 'POST', body: { paymentMethod: 'Pix', paidAt: '2026-07-10', amount } }),
        res
      );
      expect(res.statusCode).toBe(400);
    }
    expect(await db.cashEntry.count()).toBe(0);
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
