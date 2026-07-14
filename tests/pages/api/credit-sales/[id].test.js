// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/credit-sales/[id]';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let client;
let sale;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
  sale = await db.creditSale.create({
    data: { userId: user.id, clientId: client.id, description: 'Unhas', value: 80, dueDate: new Date() },
  });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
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

describe('PUT /api/credit-sales/[id]', () => {
  it('atualiza a descrição e o valor', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { value: 90 } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.item.value).toBe(90);
  });
});

describe('DELETE /api/credit-sales/[id]', () => {
  it('exclui uma venda pendente', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(200);
  });

  it('bloqueia exclusão de uma venda já paga', async () => {
    await db.creditSale.update({ where: { id: sale.id }, data: { status: 'paga' } });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(409);
  });

  it('bloqueia exclusão de uma venda com recebimento parcial', async () => {
    await db.creditSale.update({ where: { id: sale.id }, data: { paidValue: 30 } });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(409);
    expect(await db.creditSale.findUnique({ where: { id: sale.id } })).toBeTruthy();
  });
});
