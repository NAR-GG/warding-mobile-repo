import { API_HOST, fetchPlayerDetail } from 'warding-api/server';
import type { PlayerNextMatch } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';
import { readUtcOffset } from '@/shared/lib/index.server';

import { kstDateKey, kstTime } from '../../lib/schedule/rules';
import { mockScheduleSource } from '../../lib/schedule/source';
import type { ScheduleEvent } from '../../lib/schedule/types';
import { resolveImageUrl } from '../../lib/format';
import { ScheduleView } from '../schedule/ScheduleView';

/**
 * 선수 페이지 일정 탭 — 서버 컴포넌트. 데이터를 모아 클라이언트 경계(`ScheduleView`)에 넘긴다.
 *
 * - **공식 경기**는 실데이터다: `PlayerDetail.nextMatch`(이미 있는 `GET /api/mobile/players/{id}`).
 *   `PlayerPage` 가 같은 조건으로 같은 URL 을 받으므로 Next 의 요청 메모이제이션으로 한 번만 나간다.
 * - 그 밖의 공식·팬 제보 일정은 **데이터 소스 경계**(`lib/schedule/source`)의 예시 데이터다(API 없음).
 * - 로그인이면 본인이 제보해 검토 중인 일정이 섞여 온다(공개 전에는 본인에게만 보인다).
 */
export async function ScheduleTab({ playerId, loggedIn }: { playerId: number; loggedIn: boolean }) {
  const token = await readAuthToken();
  const options = token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };
  const now = new Date();
  const utcOffset = await readUtcOffset();

  const [detail, listed] = await Promise.all([
    fetchPlayerDetail(playerId, options),
    mockScheduleSource.list({ playerId, loggedIn, now, utcOffset }),
  ]);

  const events: ScheduleEvent[] = [...listed];
  if (detail.ok && detail.value.nextMatch !== null) {
    const m = matchEvent(detail.value.nextMatch, utcOffset);
    if (m !== null) events.push(m);
  }

  return <ScheduleView events={events} todayKey={kstDateKey(now, utcOffset)} loggedIn={loggedIn} />;
}

function matchEvent(m: PlayerNextMatch, utcOffset: number): ScheduleEvent | null {
  if (m.scheduledAt === null) return null; // 날짜가 없으면 날짜별 목록에 둘 곳이 없다.
  const side = (t: PlayerNextMatch['team']) => ({
    code: t.teamCode,
    logoUrl: resolveImageUrl(t.teamImageUrl, API_HOST),
  });
  return {
    id: `match-${m.matchId}`,
    origin: 'official',
    category: 'match',
    date: kstDateKey(m.scheduledAt, utcOffset),
    time: kstTime(m.scheduledAt, utcOffset),
    endTime: null,
    title: `${m.team.teamCode} vs ${m.opponent.teamCode}`,
    versus: { home: side(m.team), away: side(m.opponent) },
    subtitle: [m.leagueName, m.stage, m.bestOf > 0 ? `Bo${m.bestOf}` : ''].filter((x) => x !== '').join(' · '),
    place: null,
    link: null,
    reporter: null,
    status: 'published',
  };
}
