export const APP_COOKIE = 'warding_utc_offset';

export function isAppWebView(userAgent: string | null, hasAppCookie: boolean): boolean {
  if (hasAppCookie) return true;
  const ua = userAgent ?? '';
  if (/Android/.test(ua)) return /;\s*wv\)/.test(ua);
  if (/iPhone|iPad|iPod/.test(ua)) return !/Safari\//.test(ua);
  return false;
}

const PUBLIC_PATHS = new Set(['/', '/ads']);
const PASS_PREFIXES = ['/_next/', '/api/', '/landing/'];

export function shouldRedirectToRoot(pathname: string, userAgent: string | null, hasAppCookie: boolean): boolean {
  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith('/ads/')) return false;
  if (PASS_PREFIXES.some((p) => pathname.startsWith(p))) return false;
  if (/\.[a-z0-9]+$/i.test(pathname)) return false;
  if (pathname === '/opengraph-image' || pathname === '/twitter-image') return false;
  return !isAppWebView(userAgent, hasAppCookie);
}
