import { NextResponse, type NextRequest } from 'next/server';

import { APP_COOKIE, shouldRedirectToRoot } from '@/shared/lib/appWebView';

export function middleware(request: NextRequest) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next();
  const hasAppCookie = request.cookies.has(APP_COOKIE);
  if (shouldRedirectToRoot(request.nextUrl.pathname, request.headers.get('user-agent'), hasAppCookie)) {
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
