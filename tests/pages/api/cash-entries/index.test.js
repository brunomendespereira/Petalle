// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/cash-entries/index';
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
  await db.cashEntry.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({ cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) }, ...overrides });
}

describe('GET /api/cash-entries', () => {
  it('lista só os lançamentos do usuário autenticado', async () => {
    await db.cashEntry.create({
      data: { userId: user.id, type: 'entrada', date: new Date(), value: 50, paymentMethod: 'Pix' },
    });
    await db.cashEntry.create({
      data: {
        userId: otherUser.id,
        type: 'entrada',
        date: new Date(),
        value: 99,
        paymentMethod: 'Pix',
      },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'GET' }), res);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].value).toBe(50);
  });
});

describe('POST /api/cash-entries', () => {
  it('cria um lançamento vinculado a uma categoria do próprio usuário', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: {
          type: 'entrada',
          date: '2026-07-10',
          value: 45,
          categoryId: category.id,
          paymentMethod: 'Pix',
          description: 'Manicure - Camila',
        },
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.item).toMatchObject({ value: 45, paymentMethod: 'Pix' });
    // Regressão do bug relatado: a data persistida precisa ser sempre o
    // mesmo instante UTC para a data enviada, não importa o fuso da máquina
    // que roda o servidor — senão o dia se perde ao reconstruir a data no
    // cliente (ver lib/dates.js).
    expect(res.body.item.date.toISOString()).toBe('2026-07-10T00:00:00.000Z');
  });

  it('rejeita categoria que pertence a outro usuário', async () => {
    const otherCategory = await db.category.create({
      data: { userId: otherUser.id, name: 'Aluguel', type: 'saida' },
    });

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: {
          type: 'saida',
          date: '2026-07-10',
          value: 100,
          categoryId: otherCategory.id,
          paymentMethod: 'Pix',
        },
      }),
      res
    );

    expect(res.statusCode).toBe(400);
  });

  it('rejeita campos obrigatórios ausentes', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'POST', body: { type: 'entrada' } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('é idempotente para o mesmo clientGeneratedId (retry após resposta perdida)', async () => {
    const body = {
      type: 'entrada',
      date: '2026-07-10',
      value: 45,
      paymentMethod: 'Pix',
      clientGeneratedId: 'temp-uuid-1',
    };

    const first = mockRes();
    await handler(authedReq({ method: 'POST', body }), first);

    const second = mockRes();
    await handler(authedReq({ method: 'POST', body }), second);

    expect(second.body.item.id).toBe(first.body.item.id);
    expect(await db.cashEntry.count({ where: { userId: user.id } })).toBe(1);
  });
});
