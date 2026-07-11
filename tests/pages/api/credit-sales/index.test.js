// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/credit-sales/index';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let client;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
  await db.client.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({ cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) }, ...overrides });
}

describe('GET /api/credit-sales', () => {
  it('lista as vendas a prazo do usuário autenticado', async () => {
    await db.creditSale.create({
      data: { userId: user.id, clientId: client.id, description: 'Unhas', value: 80, dueDate: new Date() },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'GET' }), res);

    expect(res.body.items).toHaveLength(1);
  });
});

describe('POST /api/credit-sales', () => {
  it('cria uma venda a prazo pendente', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { clientId: client.id, description: 'Design de sobrancelha', value: 65, dueDate: '2026-07-20' },
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.item).toMatchObject({ status: 'pendente', value: 65 });
  });

  it('rejeita cliente de outro usuário', async () => {
    const otherUser = await db.user.create({
      data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
    });
    const otherClient = await db.client.create({ data: { userId: otherUser.id, name: 'X' } });

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { clientId: otherClient.id, description: 'X', value: 10, dueDate: '2026-07-20' },
      }),
      res
    );

    expect(res.statusCode).toBe(400);
  });

  it('é idempotente para o mesmo clientGeneratedId (retry após resposta perdida)', async () => {
    const body = {
      clientId: client.id,
      description: 'Design de sobrancelha',
      value: 65,
      dueDate: '2026-07-20',
      clientGeneratedId: 'temp-uuid-1',
    };

    const first = mockRes();
    await handler(authedReq({ method: 'POST', body }), first);

    const second = mockRes();
    await handler(authedReq({ method: 'POST', body }), second);

    expect(second.body.item.id).toBe(first.body.item.id);
    expect(await db.creditSale.count({ where: { userId: user.id } })).toBe(1);
  });
});
