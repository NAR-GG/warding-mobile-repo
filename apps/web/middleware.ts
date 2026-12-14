import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, LANG_HEADER } from 'warding-i18n';

export const config = { matcher: ['/en', '/en/:path*'] };

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = url.pathname.replace(/^\/en/, '') || '/';
  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, 'en');
  const response = NextResponse.rewrite(url, { request: { headers } });
  response.cookies.set(LANG_COOKIE, 'en', { path: '/', maxAge: 60 * 60 * 24 * 365 });
  return response;
}
