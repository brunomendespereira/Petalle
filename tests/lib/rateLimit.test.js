// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { checkRateLimit } from '@/lib/rateLimit';

describe('checkRateLimit', () => {
  it('permite requisições dentro do limite', () => {
    const key = `teste-${Math.random()}`;
    expect(checkRateLimit(key, { limit: 3, windowMs: 1000 })).toBe(true);
    expect(checkRateLimit(key, { limit: 3, windowMs: 1000 })).toBe(true);
    expect(checkRateLimit(key, { limit: 3, windowMs: 1000 })).toBe(true);
  });

  it('bloqueia a partir do limite dentro da janela', () => {
    const key = `teste-${Math.random()}`;
    checkRateLimit(key, { limit: 2, windowMs: 1000 });
    checkRateLimit(key, { limit: 2, windowMs: 1000 });
    expect(checkRateLimit(key, { limit: 2, windowMs: 1000 })).toBe(false);
  });

  it('chaves diferentes têm contadores independentes', () => {
    const keyA = `a-${Math.random()}`;
    const keyB = `b-${Math.random()}`;
    checkRateLimit(keyA, { limit: 1, windowMs: 1000 });
    expect(checkRateLimit(keyB, { limit: 1, windowMs: 1000 })).toBe(true);
  });
});
