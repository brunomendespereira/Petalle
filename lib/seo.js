export const DEFAULT_SEO_DESCRIPTION =
  'App simples e gratuito para negócios de estética controlarem entradas, saídas, clientes e vendas a prazo — funciona até offline.';

export function buildSeoTags({ title, description, path = '/', siteUrl }) {
  return {
    title,
    description: description || DEFAULT_SEO_DESCRIPTION,
    url: `${siteUrl}${path}`,
  };
}
