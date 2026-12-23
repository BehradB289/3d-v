export const DEFAULT_AI_BASE_URL = 'https://16-192-220-89.sslip.io/ai';
export const DEFAULT_AI_API_KEY = 'shz-vitrine-2026-x9K4mP7qR2';
export const DEFAULT_AI_MODEL = 'shiraz-exhibition-ai';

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
  const apiKey = readViteEnv('VITE_AI_API_KEY') || DEFAULT_AI_API_KEY;
  const rawBase = readViteEnv('VITE_AI_BASE_URL') || DEFAULT_AI_BASE_URL;
  const baseUrl = rawBase.replace(/\/+$/, '');
  const model = readViteEnv('VITE_AI_MODEL') || DEFAULT_AI_MODEL;

  return {
    apiKey,
    baseUrl,
    model,
    isConfigured: apiKey.length > 0 && baseUrl.length > 0,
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
