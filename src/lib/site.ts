/**
 * URL canônica do site (sem barra final).
 * Ordem de prioridade:
 * 1. `NEXT_PUBLIC_SITE_URL` (override manual)
 * 2. `URL` (injetada automaticamente pelo Netlify em produção)
 * 3. `DEPLOY_PRIME_URL` (injetada pelo Netlify em Deploy Previews)
 * 4. `http://localhost:3000` (desenvolvimento local)
 */
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.URL,
    process.env.DEPLOY_PRIME_URL,
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (trimmed) return trimmed.replace(/\/$/, "");
  }
  return "http://localhost:3000";
}
