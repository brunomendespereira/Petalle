// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/cash-entries/[id]';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let entry;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  entry = await db.cashEntry.create({
    data: { userId: user.id, type: 'entrada', date: new Date(), value: 50, paymentMethod: 'Pix' },
  });
});

afterEach(async () => {
  await db.cashEntry.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({
    cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) },
    query: { id: entry.id },
    ...overrides,
  });
}

describe('PUT /api/cash-entries/[id]', () => {
  it('atualiza o valor do lançamento', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { value: 80 } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.item.value).toBe(80);
  });
});

describe('DELETE /api/cash-entries/[id]', () => {
  it('exclui o lançamento do próprio usuário', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(200);
    expect(await db.cashEntry.findUnique({ where: { id: entry.id } })).toBeNull();
  });

  it('bloqueia exclusão de um lançamento gerado por recebimento de venda a prazo', async () => {
    const client = await db.client.create({ data: { userId: user.id, name: 'Camila' } });
    const sale = await db.creditSale.create({
      data: {
        userId: user.id,
        clientId: client.id,
        description: 'Unhas',
        value: 80,
        paidValue: 50,
        dueDate: new Date(),
      },
    });
    const paymentEntry = await db.cashEntry.create({
      data: {
        userId: user.id,
        type: 'entrada',
        date: new Date(),
        value: 50,
        paymentMethod: 'Pix',
        creditSaleId: sale.id,
      },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE', query: { id: paymentEntry.id } }), res);

    expect(res.statusCode).toBe(409);
    expect(await db.cashEntry.findUnique({ where: { id: paymentEntry.id } })).toBeTruthy();

    await db.cashEntry.deleteMany();
    await db.creditSale.deleteMany();
    await db.client.deleteMany();
  });
});
