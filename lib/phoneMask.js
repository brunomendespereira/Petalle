// Máscara de telefone BR (DDD + número), progressiva conforme o usuário
// digita. Distingue fixo (8 dígitos) de celular (9 dígitos) pelo total de
// dígitos já digitados, não por um formato fixo — permite corrigir a
// máscara conforme mais dígitos entram.
export function formatPhoneBR(value) {
  const digits = String(value).replace(/\D/g, '').slice(0, 11);

  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;

  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);

  if (rest.length <= 4) return `(${ddd}) ${rest}`;

  const splitAt = digits.length > 10 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, splitAt)}-${rest.slice(splitAt)}`;
}
