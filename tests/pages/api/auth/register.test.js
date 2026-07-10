// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import db from '@/lib/db';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { DEFAULT_CATEGORIES } from '@/lib/categories';
import handler from '@/pages/api/auth/register';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

afterEach(async () => {
  await db.category.deleteMany();
  await db.user.deleteMany();
});

describe('POST /api/auth/register', () => {
  it('cria o usuário, semeia categorias padrão e autentica com cookie de sessão', async () => {
    const req = mockReq({
      body: {
        businessName: 'Juliana Estética',
        email: 'juliana@example.com',
        password: 'senhaSegura123',
      },
    });
    const res = mockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.user).toMatchObject({
      businessName: 'Juliana Estética',
      email: 'juliana@example.com',
    });
    expect(res.body.user.passwordHash).toBeUndefined();

    const cookie = res.getHeader('Set-Cookie');
    expect(cookie).toContain(SESSION_COOKIE_NAME);
    const token = cookie.split(`${SESSION_COOKIE_NAME}=`)[1].split(';')[0];
    expect(verifySessionToken(token).sub).toBe(res.body.user.id);

    const categories = await db.category.findMany({ where: { userId: res.body.user.id } });
    expect(categories).toHaveLength(
      DEFAULT_CATEGORIES.entrada.length + DEFAULT_CATEGORIES.saida.length
    );
  });

  it('rejeita cadastro com e-mail já usado', async () => {
    const body = {
      businessName: 'Juliana Estética',
      email: 'duplicado@example.com',
      password: 'senhaSegura123',
    };

    await handler(mockReq({ body }), mockRes());
    const res = mockRes();
    await handler(mockReq({ body }), res);

    expect(res.statusCode).toBe(409);
  });

  it('rejeita quando faltam campos obrigatórios', async () => {
    const res = mockRes();
    await handler(mockReq({ body: { email: 'sem-nome@example.com' } }), res);

    expect(res.statusCode).toBe(400);
  });

  it('rejeita métodos diferentes de POST', async () => {
    const res = mockRes();
    await handler(mockReq({ method: 'GET' }), res);

    expect(res.statusCode).toBe(405);
  });
});
