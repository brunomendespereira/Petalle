// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/clients/index';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let otherUser;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  otherUser = await db.user.create({
    data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
});

afterEach(async () => {
  await db.client.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({ cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) }, ...overrides });
}

describe('GET /api/clients', () => {
  it('lista só os clientes do usuário autenticado', async () => {
    await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
    await db.client.create({ data: { userId: otherUser.id, name: 'Outra Pessoa' } });

    const res = mockRes();
    await handler(authedReq({ method: 'GET' }), res);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Camila Souza');
  });
});

describe('POST /api/clients', () => {
  it('cria um cliente com nome e telefone opcional', async () => {
    const res = mockRes();
    await handler(
      authedReq({ method: 'POST', body: { name: 'Fernanda Lima', phone: '11999990000' } }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.item).toMatchObject({ name: 'Fernanda Lima', phone: '11999990000' });
  });

  it('rejeita sem nome', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'POST', body: {} }), res);
    expect(res.statusCode).toBe(400);
  });

  it('é idempotente para o mesmo clientGeneratedId (retry após resposta perdida)', async () => {
    const body = { name: 'Fernanda Lima', clientGeneratedId: 'temp-uuid-1' };

    const first = mockRes();
    await handler(authedReq({ method: 'POST', body }), first);
    expect(first.statusCode).toBe(201);

    const second = mockRes();
    await handler(authedReq({ method: 'POST', body }), second);

    expect(second.body.item.id).toBe(first.body.item.id);

    const all = await db.client.findMany({ where: { userId: user.id } });
    expect(all).toHaveLength(1);
  });
});
