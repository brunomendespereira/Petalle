// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/categories/[id]';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let otherUser;
let category;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  otherUser = await db.user.create({
    data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  category = await db.category.create({
    data: { userId: user.id, name: 'Manicure', type: 'entrada' },
  });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
  await db.cashEntry.deleteMany();
  await db.client.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({
    cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) },
    query: { id: category.id },
    ...overrides,
  });
}

describe('PUT /api/categories/[id]', () => {
  it('atualiza uma categoria do próprio usuário', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { name: 'Manicure Premium' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.item.name).toBe('Manicure Premium');
  });

  it('retorna 404 para categoria de outro usuário', async () => {
    const res = mockRes();
    await handler(
      mockReq({
        cookies: { [SESSION_COOKIE_NAME]: signSessionToken(otherUser) },
        query: { id: category.id },
        method: 'PUT',
        body: { name: 'Hackeado' },
      }),
      res
    );

    expect(res.statusCode).toBe(404);
  });
});

describe('DELETE /api/categories/[id]', () => {
  it('exclui a categoria quando não está em uso', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(200);
    expect(await db.category.findUnique({ where: { id: category.id } })).toBeNull();
  });

  it('bloqueia exclusão quando a categoria está em uso por um lançamento', async () => {
    await db.cashEntry.create({
      data: {
        userId: user.id,
        type: 'entrada',
        date: new Date(),
        value: 50,
        categoryId: category.id,
        paymentMethod: 'Pix',
      },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(409);
    expect(await db.category.findUnique({ where: { id: category.id } })).not.toBeNull();
  });

  it('bloqueia exclusão quando a categoria está em uso por uma venda a prazo', async () => {
    const client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
    await db.creditSale.create({
      data: {
        userId: user.id,
        clientId: client.id,
        categoryId: category.id,
        description: 'Manicure',
        value: 45,
        dueDate: new Date(),
      },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(409);
    expect(await db.category.findUnique({ where: { id: category.id } })).not.toBeNull();
  });
});
