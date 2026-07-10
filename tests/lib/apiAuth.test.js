// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { requireUserId } from '@/lib/apiAuth';
import { mockReq, mockRes } from '../helpers/mockReqRes';

describe('requireUserId', () => {
  it('retorna o userId quando o cookie de sessão é válido', () => {
    const token = signSessionToken({ id: 'user_1' });
    const req = mockReq({ cookies: { [SESSION_COOKIE_NAME]: token } });
    const res = mockRes();

    expect(requireUserId(req, res)).toBe('user_1');
  });

  it('responde 401 e retorna null quando não há sessão', () => {
    const res = mockRes();

    expect(requireUserId(mockReq({ cookies: {} }), res)).toBeNull();
    expect(res.statusCode).toBe(401);
  });
});
