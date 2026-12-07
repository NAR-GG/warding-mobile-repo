// 서버 전용 — 쿠키는 요청마다 다르므로 서버 컴포넌트·로더가 읽는다. 클라이언트는 `UtcOffsetProvider` 로 받는다.
import 'server-only';

import { cookies } from 'next/headers';

import { UTC_OFFSET_COOKIE, parseUtcOffset } from './utcOffset';

/** 이 요청의 기기 UTC 오프셋(분). 쿠키가 없거나 이상하면 KST(540). */
export async function readUtcOffset(): Promise<number> {
  return parseUtcOffset((await cookies()).get(UTC_OFFSET_COOKIE)?.value);
}
