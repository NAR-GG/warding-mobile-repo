import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, LANG_HEADER } from 'warding-i18n';

export const config = { matcher: ['/en', '/en/:path*', '/vi', '/vi/:path*'] };

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const lang = url.pathname.startsWith('/vi') ? 'vi' : 'en';
  url.pathname = url.pathname.slice(lang.length + 1) || '/';
  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, lang);
  const response = NextResponse.rewrite(url, { request: { headers } });
  response.cookies.set(LANG_COOKIE, lang, { path: '/', maxAge: 60 * 60 * 24 * 365 });
  return response;
}
