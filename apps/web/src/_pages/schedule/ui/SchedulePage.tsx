import Link from 'next/link';
import { expandAllLeagues } from 'warding-api';
import { fetchScheduleCalendar, fetchScheduleFilters, fetchSchedulesByDate } from 'warding-api/server';

import { isValidMonth, monthOf, pickDate, shiftMonth, todayKst } from '../lib/calendar';
import { scheduleHref as href } from '../lib/href';

import { CalendarGrid } from './CalendarGrid';
import { MatchCard } from './MatchCard';
import { ScheduleHeader } from './ScheduleHeader';
import { SpoilerScope } from './SpoilerScope';
import { SpoilerToggle } from './SpoilerToggle';

type Search = { month?: string; date?: string; league?: string };

/**
 * 일정(월 캘린더 + 하루 경기) — Flutter `schedule_screen.dart` 의 웹 구현.
 *
 * **비회원 조회가 열려 있어** SSR 로 그리고 공유 캐시를 쓴다. 상태는 전부 URL
 * 쿼리(`month`·`date`·`league`)라 클라이언트 JS 가 헤더 하나뿐이다.
 *
 * 이번 슬라이스의 범위: 리그 칩·월 이동·날짜 선택·경기 카드. 팀 필터·시즌/스플릿
 * 목록 모드·경기 알림 토글은 네이티브 전환 때 따로 옮긴다.
 */
export async function SchedulePage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const today = todayKst();
  const month = isValidMonth(sp.month) ? sp.month : monthOf(today);

  const filters = await fetchScheduleFilters('LCK', { revalidate: 3600 });
  // 네이티브 기본 필터는 ['ALL'] 이다 — 서버 `defaultLeague`(WORLDS)가 아니라 ALL 로 시작한다.
  const serverLeagues = filters.ok ? filters.value.leagues : [];
  const leagues = serverLeagues.some((l) => l.code === 'ALL')
    ? serverLeagues
    : [{ code: 'ALL', name: '전체' }, ...serverLeagues];
  const league = leagues.some((l) => l.code === sp.league) ? (sp.league as string) : 'ALL';
  // 캘린더는 ALL 을 그대로 받지만 날짜별 조회는 ALL 을 400 으로 거부하는 날이 있어 펼친다.
  const dayLeagues = expandAllLeagues(
    [league],
    serverLeagues.map((l) => l.code),
  );

  const calendar = await fetchScheduleCalendar({ month, leagues: [league] }, { revalidate: 60 });
  const days = calendar.ok ? calendar.value : [];
  const counts = Object.fromEntries(days.map((d) => [d.date, d.matchCount]));

  const date = pickDate({ date: sp.date, month, today, matchDates: days.map((d) => d.date) });
  // 캐시: 오늘·미래(KST)는 no-store, 지난 날짜만 짧게 캐시한다. 진행 중 경기는 점수가
  // 계속 바뀌는데 날짜 단위 캐시는 live 여부를 모른 채 30초씩 낡은 점수를 보여 주기 때문이다
  // (네이티브도 live 가 있으면 캐시하지 않는다). 지난 날짜는 live 일 수 없고 결과가 굳어 있다.
  // 'live 있을 때만 재조회' 방식은 낡은 응답을 한 번은 받아야 알 수 있어 채택하지 않았다.
  const matches = await fetchSchedulesByDate(
    { date, leagues: dayLeagues },
    date < today ? { revalidate: 60 } : { cache: 'no-store' },
  );

  return (
    <SpoilerScope>
    <main className="sc">
      <ScheduleHeader />

      {leagues.length > 0 ? (
        <nav className="sc-leagues" aria-label="리그">
          {leagues.map((l) => (
            <Link
              key={l.code}
              className={`sc-chip${l.code === league ? ' sc-chip--on' : ''}`}
              href={href({ month, league: l.code })}
              replace
            >
              {l.name || l.code}
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="sc-month">
        <Link className="sc-month__nav" href={href({ month: shiftMonth(month, -1), league })} replace aria-label="이전 달">
          ‹
        </Link>
        <span className="sc-month__label">
          {month.slice(0, 4)}년 {Number(month.slice(5, 7))}월
        </span>
        <Link className="sc-month__nav" href={href({ month: shiftMonth(month, 1), league })} replace aria-label="다음 달">
          ›
        </Link>
      </div>

      <CalendarGrid month={month} selected={date} today={today} league={league} counts={counts} />

      <section className="sc-list">
        <h2 className="sc-list__title">
          {Number(date.slice(5, 7))}월 {Number(date.slice(8, 10))}일 경기
        </h2>
        <SpoilerToggle />
        {!matches.ok ? (
          <p className="sc-empty">경기를 불러오지 못했어요</p>
        ) : matches.value.length === 0 ? (
          <p className="sc-empty">이 날은 경기가 없어요</p>
        ) : (
          <ul className="sc-cards">
            {matches.value.map((m) => (
              <MatchCard key={m.matchId} match={m} />
            ))}
          </ul>
        )}
      </section>
    </main>
    </SpoilerScope>
  );
}
