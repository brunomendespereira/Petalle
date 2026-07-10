// Rate limit em memória — suficiente porque o deploy é um único container
// (sem múltiplas instâncias concorrentes disputando o mesmo limite).
const hits = new Map();

export function checkRateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const windowStart = now - windowMs;

  const timestamps = (hits.get(key) ?? []).filter((t) => t > windowStart);
  timestamps.push(now);
  hits.set(key, timestamps);

  return timestamps.length <= limit;
}
