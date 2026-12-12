import type { NextRequest } from 'next/server';

import { pickStoreUrl } from '@/shared/lib/storeLinks';

/**
 * 스마트 링크 — 앱 설치 QR 이 가리키는 주소다(`shared/app-only`). 기기를 보고 App Store·Google Play 로 보내고,
 * 모바일이 아니면 랜딩(`/`)으로 보낸다. 같은 주소가 기기마다 다른 곳으로 가므로 캐시하지 않는다.
 *
 * 랜딩은 **상대 경로**(`/`)로 보낸다 — 프로덕션은 nginx 뒤라 `request.url` 의 호스트가 내부 주소일 수 있다.
 */
export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const target = pickStoreUrl(request.headers.get('user-agent')) ?? '/';
  return new Response(null, {
    status: 307,
    headers: { location: target, 'cache-control': 'no-store', vary: 'user-agent' },
  });
}
