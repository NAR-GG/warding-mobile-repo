import { API_HOST, fetchPlayerSchedule } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { readUtcOffset } from '@/shared/lib/index.server';

import { kstDateKey } from '../../lib/schedule/rules';
import { scheduleRange, toScheduleEvents } from '../../lib/schedule/source';
import { ScheduleView } from '../schedule/ScheduleView';

/**
 * 선수 페이지 일정 탭 — 서버 컴포넌트. `GET /api/mobile/players/{id}/schedule` **한 번**으로 소속 팀 공식 경기 +
 * 승인된 팬 일정 + (로그인이면) 내가 제보한 검토 중 일정을 받아 클라이언트 경계(`ScheduleView`)에 넘긴다.
 *
 * - 로그인 여부로 응답이 갈리므로 토큰이 있으면 `no-store`, 없으면 짧게 캐시한다.
 * - 받는 기간은 `scheduleRange`(지난 2주 ~ 앞으로 48일, 서버 상한 62일 안).
 * - 요청이 실패하면 빈 목록으로 그린다(화면이 "예정된 일정이 없어요" 를 보인다) — 탭 하나의 실패가
 *   페이지 전체를 막지 않게 한다.
 */
export async function ScheduleTab({ playerId, loggedIn }: { playerId: number; loggedIn: boolean }) {
  const token = await readAuthToken();
  const options = token === null ? { revalidate: 15 } : { token, cache: 'no-store' as const };
  const now = new Date();
  const utcOffset = await readUtcOffset();
  const todayKey = kstDateKey(now, utcOffset);

  const res = await fetchPlayerSchedule(playerId, scheduleRange(todayKey), options);
  const events = res.ok ? toScheduleEvents(res.value.items, utcOffset, API_HOST) : [];

  return <ScheduleView playerId={playerId} events={events} todayKey={todayKey} loggedIn={loggedIn} />;
}
