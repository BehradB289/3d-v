export interface GeminiRuntimeConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  isConfigured: boolean;
}

function readViteEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (metaEnv?.[key] ?? '').trim();
  } catch {
    return '';
  }
}

export function getGeminiConfig(): GeminiRuntimeConfig {
  const apiKey = readViteEnv('VITE_GEMINI_API_KEY');
  const rawBase = readViteEnv('VITE_GEMINI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta';
  const baseUrl = rawBase.replace(/\/+$/, '');
  const model = readViteEnv('VITE_GEMINI_MODEL') || 'gemini-helium';

  return {
    apiKey,
    baseUrl,
    model,
    isConfigured: apiKey.length > 0,
  };
}

/**
 * Resolves static assets inside `public/` safely across both root domains
 * and GitHub Pages subpaths (`username.github.io/repo-name/`).
 */
export function resolvePublicAsset(relativePath: string): string {
  const cleanPath = relativePath.replace(/^\/+/, '');
  const base = readViteEnv('BASE_URL') || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleanPath}`;
}
