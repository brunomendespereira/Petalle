import { describe, it, expect } from 'vitest';
import { buildSeoTags, DEFAULT_SEO_DESCRIPTION } from '@/lib/seo';

describe('buildSeoTags', () => {
  it('monta a url canônica a partir do siteUrl e do path', () => {
    const tags = buildSeoTags({ title: 'Petalle', path: '/login', siteUrl: 'https://petalle.com.br' });
    expect(tags.url).toBe('https://petalle.com.br/login');
  });

  it('usa a descrição padrão quando nenhuma é informada', () => {
    const tags = buildSeoTags({ title: 'Petalle', siteUrl: 'https://petalle.com.br' });
    expect(tags.description).toBe(DEFAULT_SEO_DESCRIPTION);
  });

  it('usa a descrição informada quando presente', () => {
    const tags = buildSeoTags({ title: 'X', description: 'Custom', siteUrl: 'https://petalle.com.br' });
    expect(tags.description).toBe('Custom');
  });
});
