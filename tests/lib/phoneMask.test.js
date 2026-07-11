import { describe, it, expect } from 'vitest';
import { formatPhoneBR } from '@/lib/phoneMask';

describe('formatPhoneBR', () => {
  it('retorna vazio para entrada vazia', () => {
    expect(formatPhoneBR('')).toBe('');
  });

  it('formata parcialmente enquanto o usuário digita', () => {
    expect(formatPhoneBR('1')).toBe('(1');
    expect(formatPhoneBR('11')).toBe('(11');
    expect(formatPhoneBR('119')).toBe('(11) 9');
    expect(formatPhoneBR('11999')).toBe('(11) 999');
  });

  it('formata um celular completo (11 dígitos, DDD + 9)', () => {
    expect(formatPhoneBR('11999990000')).toBe('(11) 99999-0000');
  });

  it('formata um fixo completo (10 dígitos, DDD + 8)', () => {
    expect(formatPhoneBR('1133334444')).toBe('(11) 3333-4444');
  });

  it('ignora caracteres não numéricos na entrada', () => {
    expect(formatPhoneBR('(11) 99999-0000')).toBe('(11) 99999-0000');
    expect(formatPhoneBR('11 99999 0000 abc')).toBe('(11) 99999-0000');
  });

  it('ignora dígitos além do 11º', () => {
    expect(formatPhoneBR('119999900001234')).toBe('(11) 99999-0000');
  });
});
