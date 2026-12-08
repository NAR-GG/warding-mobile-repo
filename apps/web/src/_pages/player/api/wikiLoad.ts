import 'server-only';

import { getTranslations } from 'next-intl/server';
import { fetchPlayerWiki, fetchPlayerWikiRevisions } from 'warding-api/server';
import type { Failure, PlayerWiki } from 'warding-api';

import { positionFromRole } from '../lib/format';
import { toWikiData, wikiTeamLabel, type WikiData } from '../lib/wiki';

// **'use server' 가 아니다.** 서버 컴포넌트(`WikiTab`)와 서버 액션(`wikiActions`)이 직접 부르는 함수라,
// 서버 액션으로 만들면 클라이언트가 호출할 수 있는 공개 엔드포인트가 된다.

/** 이력 첫 화면에 싣는 개수 / "이전 이력 더 보기" 한 번에 붙는 개수(서버 `size` 는 1~50). */
export const REVISIONS_FIRST = 10;
export const REVISIONS_MORE = 20;

/** 위키 읽기 옵션 — 비회원은 공유 캐시(15초), 로그인은 캐시하지 않는다(`reportedByMe`·`editBlocked` 가 사용자마다 다르다). */
export const wikiReadOptions = (token: string | null) =>
  token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };

export type WikiLoad = { ok: true; data: WikiData } | { ok: false; failure: Failure };

/**
 * 위키 본문 + 이력 첫 페이지를 받아 화면 모델로 옮긴다.
 *
 * 본문 요청이 실패하면 `ok: false`(위키 탭을 못 그린다). **이력만 실패하면 빈 이력으로 그린다** — 이력 수는 본문
 * 응답에 있어 "이력 N" 은 그대로 보이고, 눌러서 더 받을 수 있게 `nextCursor` 는 비워 둔다(재시도 경로 없음 — 한계).
 * 소속 한 줄은 서버 위키 응답의 `teamName`·`role` 이다(전에는 상세 응답의 팀 코드를 썼다).
 */
export async function loadWikiData(
  playerId: number,
  token: string | null,
  now: Date,
  /** 이미 받은 위키 본문(저장 응답). 주면 본문은 다시 받지 않고 이력만 받는다. */
  prefetched?: PlayerWiki,
): Promise<WikiLoad> {
  const options = wikiReadOptions(token);
  const [wiki, revisions, tp] = await Promise.all([
    prefetched === undefined ? fetchPlayerWiki(playerId, options) : Promise.resolve({ ok: true as const, value: prefetched }),
    fetchPlayerWikiRevisions(playerId, { size: REVISIONS_FIRST }, options),
    getTranslations('player'),
  ]);
  if (!wiki.ok) return { ok: false, failure: wiki.failure };
  const team = wikiTeamLabel(wiki.value.info, (role) => positionFromRole(role, tp));
  const page = revisions.ok ? revisions.value : { items: [], nextCursor: null };
  return { ok: true, data: toWikiData(wiki.value, page, now, team) };
}
