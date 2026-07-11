import { describe, it, expect } from 'vitest';
import { detectPlatform } from '@/lib/platform';

describe('detectPlatform', () => {
  it('detecta iPhone pelo user agent', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
    });
    expect(result.os).toBe('ios');
  });

  it('detecta iPad moderno, que se reporta como Mac com suporte a toque', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6)',
      platform: 'MacIntel',
      maxTouchPoints: 5,
    });
    expect(result.os).toBe('ios');
  });

  it('detecta Android pelo user agent', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    });
    expect(result.os).toBe('android');
  });

  it('cai em desktop quando não é iOS nem Android', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
      maxTouchPoints: 0,
    });
    expect(result.os).toBe('desktop');
  });

  it('reporta isStandalone true quando o display-mode é standalone', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
      matchesStandaloneDisplayMode: true,
    });
    expect(result.isStandalone).toBe(true);
  });

  it('reporta isStandalone true via navigator.standalone (Safari iOS)', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
      navigatorStandalone: true,
    });
    expect(result.isStandalone).toBe(true);
  });

  it('reporta isStandalone false quando nenhum sinal indica app instalado', () => {
    const result = detectPlatform({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
    });
    expect(result.isStandalone).toBe(false);
  });
});
