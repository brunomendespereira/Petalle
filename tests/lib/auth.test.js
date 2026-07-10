import { describe, it, expect, beforeAll } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  setSessionCookie,
  clearSessionCookie,
  getUserIdFromRequest,
  generateResetToken,
  hashToken,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

describe('hashPassword / verifyPassword', () => {
  it('gera um hash diferente da senha original', async () => {
    const hash = await hashPassword('minhaSenha123');
    expect(hash).not.toBe('minhaSenha123');
  });

  it('verifica a senha correta como válida', async () => {
    const hash = await hashPassword('minhaSenha123');
    await expect(verifyPassword('minhaSenha123', hash)).resolves.toBe(true);
  });

  it('rejeita senha incorreta', async () => {
    const hash = await hashPassword('minhaSenha123');
    await expect(verifyPassword('outraSenha', hash)).resolves.toBe(false);
  });
});

describe('signSessionToken / verifySessionToken', () => {
  it('gera um token que resolve de volta para o id do usuário', () => {
    const token = signSessionToken({ id: 'user_123' });
    const payload = verifySessionToken(token);
    expect(payload.sub).toBe('user_123');
  });

  it('retorna null para token inválido', () => {
    expect(verifySessionToken('token-invalido')).toBeNull();
  });
});

describe('cookies de sessão', () => {
  function mockRes() {
    const headers = {};
    return {
      setHeader: (name, value) => {
        headers[name] = value;
      },
      getHeader: (name) => headers[name],
    };
  }

  it('setSessionCookie define um cookie HttpOnly com o token', () => {
    const res = mockRes();
    setSessionCookie(res, 'algum-token');
    const cookie = res.getHeader('Set-Cookie');
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=algum-token`);
    expect(cookie).toContain('HttpOnly');
  });

  it('clearSessionCookie expira o cookie', () => {
    const res = mockRes();
    clearSessionCookie(res);
    expect(res.getHeader('Set-Cookie')).toContain('Max-Age=0');
  });
});

describe('getUserIdFromRequest', () => {
  it('retorna null quando não há cookie de sessão', () => {
    expect(getUserIdFromRequest({ cookies: {} })).toBeNull();
  });

  it('retorna o id do usuário quando o cookie tem um token válido', () => {
    const token = signSessionToken({ id: 'user_abc' });
    const req = { cookies: { [SESSION_COOKIE_NAME]: token } };
    expect(getUserIdFromRequest(req)).toBe('user_abc');
  });
});

describe('reset de senha', () => {
  it('gera um token cujo hash bate com hashToken(token)', () => {
    const { token, tokenHash } = generateResetToken();
    expect(hashToken(token)).toBe(tokenHash);
  });

  it('gera tokens diferentes a cada chamada', () => {
    const a = generateResetToken();
    const b = generateResetToken();
    expect(a.token).not.toBe(b.token);
  });
});
