export const DEFAULT_SHARED_ORIGIN = 'https://hnc-competition.vercel.app';

export const BRANDED_ROUTE_PATH = '/hnc-competition';

function isBrandedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower.includes('hnc-competition') || lower.includes('hnccompetition');
}

function isPreviewOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower.endsWith('.run.app') ||
    lower.endsWith('.local')
  );
}

export function sanitizePublicOrigin(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject dangerous or relative schemes upfront
  if (/^(javascript|data|vbscript|file):/i.test(trimmed) || trimmed.startsWith('/')) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      // Allow localhost only for local dev testing
      if (parsed.hostname !== 'localhost') {
        return null;
      }
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function getStoredPublicOrigin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('hnc_platform_settings_v2');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizePublicOrigin(parsed?.publicAppUrl);
  } catch {
    return null;
  }
}

export function getShareOrigin(customPublicUrl?: string | null): string {
  const explicitOrigin = sanitizePublicOrigin(customPublicUrl);
  if (explicitOrigin) return explicitOrigin;

  const storedOrigin = getStoredPublicOrigin();
  if (storedOrigin) return storedOrigin;

  const envUrl =
    typeof import.meta !== 'undefined' && (import.meta as any).env
      ? (import.meta as any).env.VITE_PUBLIC_APP_URL
      : undefined;
  const envOrigin = sanitizePublicOrigin(envUrl);
  if (envOrigin) return envOrigin;

  if (typeof window !== 'undefined' && window.location?.origin) {
    const host = window.location.hostname || '';
    if (host && !isPreviewOrLocalHost(host)) {
      return window.location.origin;
    }
  }

  return DEFAULT_SHARED_ORIGIN;
}

export interface BuildBrandedShareUrlOptions {
  customPublicUrl?: string | null;
  competitionId?: string | null;
  referralCode?: string | null;
  register?: boolean;
}

/**
 * Generates clean, standardized HNC Competition links across the entire platform:
 *   - Branded domains: https://hnc-competition.vercel.app/?register=true&ref=HNC-123
 *   - Generic hosts:   https://<domain>/hnc-competition?register=true&ref=HNC-123
 */
export function buildBrandedShareUrl(options: BuildBrandedShareUrlOptions = {}): string {
  const origin = getShareOrigin(options.customPublicUrl);
  const params = new URLSearchParams();

  const compId = options.competitionId?.trim();
  const refCode = options.referralCode?.trim();

  if (compId) {
    params.set('comp', compId);
  }
  if (options.register) {
    params.set('register', 'true');
  }
  if (refCode) {
    params.set('ref', refCode);
  }

  let useRootPath = false;
  try {
    useRootPath = isBrandedHostname(new URL(origin).hostname);
  } catch {
    useRootPath = false;
  }

  const query = params.toString();
  if (useRootPath) {
    return query ? `${origin}/?${query}` : origin;
  }
  return query ? `${origin}${BRANDED_ROUTE_PATH}?${query}` : `${origin}${BRANDED_ROUTE_PATH}`;
}

export function getDisplayPortalHost(customPublicUrl?: string | null): string {
  const url = buildBrandedShareUrl({ customPublicUrl });
  try {
    const parsed = new URL(url);
    return isBrandedHostname(parsed.hostname)
      ? parsed.host
      : `${parsed.host}${BRANDED_ROUTE_PATH}`;
  } catch {
    return 'hnc-competition.vercel.app';
  }
}
