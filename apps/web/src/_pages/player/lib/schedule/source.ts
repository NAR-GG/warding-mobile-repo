/**
 * 선수 일정 데이터 소스 경계 — **백엔드 설계 전 — 서버 연동 시 이 소스만 교체.**
 *
 * 팬 일정 제보·검수 API 가 아직 없다(spec "필요한 API" 표의 '새로'). 없는 엔드포인트를
 * 지어내 부르지 않고, UI 는 [ScheduleSource] 인터페이스만 본다. 지금 구현은 목업(예시
 * 데이터, spec 의 '예시 데이터' 구분)이고, 오늘 날짜를 기준으로 상대 날짜를 만들어
 * 언제 열어도 "다가오는 일정" 이 비지 않는다.
 *
 * 공식 경기 일정의 실데이터(`PlayerDetail.nextMatch`)는 이 소스가 아니라 `ScheduleTab` 이
 * 실제 API 로 받아 얹는다.
 */
import { addDays, kstDateKey } from './rules';
import type { ScheduleEvent } from './types';

export interface ScheduleSource {
  /** 공개된 일정 + (로그인이면) 본인이 제보해 검토 중인 일정. 정렬은 부르는 쪽이 한다. */
  list(input: { playerId: number; loggedIn: boolean; now: Date; utcOffset?: number }): Promise<ScheduleEvent[]>;
}

const base = {
  versus: null,
  subtitle: null,
  place: null,
  link: null,
  reporter: null,
  endTime: null,
  status: 'published' as const,
};

export const mockScheduleSource: ScheduleSource = {
  async list({ playerId, loggedIn, now, utcOffset }) {
    const today = kstDateKey(now, utcOffset);
    const day = (n: number) => addDays(today, n);
    const id = (k: string) => `mock-${playerId}-${k}`;
    const events: ScheduleEvent[] = [
      {
        ...base,
        id: id('stream'),
        origin: 'official',
        category: 'broadcast',
        date: day(3),
        time: '18:00',
        title: '공식 유튜브 · 월즈 비하인드',
        link: 'youtube.com/@official',
      },
      {
        ...base,
        id: id('screening'),
        origin: 'fan',
        category: 'support',
        date: day(3),
        time: '14:00',
        endTime: '19:00',
        title: '월즈 응원 상영회',
        place: '홍대 ○○ 상영관',
        reporter: '도란바라기',
      },
      {
        ...base,
        id: id('guest'),
        origin: 'fan',
        category: 'broadcast',
        date: day(8),
        time: '20:00',
        title: '○○ 방송 게스트 출연',
        link: '방송인 공지 링크',
        reporter: '탑신병자',
      },
      {
        ...base,
        id: id('far1'),
        origin: 'official',
        category: 'event',
        date: day(40),
        time: '15:00',
        title: '시즌 개막 팬 페스티벌',
        place: '코엑스 ○홀',
      },
      {
        ...base,
        id: id('past'),
        origin: 'official',
        category: 'event',
        date: day(-6),
        time: '13:00',
        title: '팬 사인회',
        place: '성수 ○○ 스튜디오',
      },
    ];
    if (loggedIn) {
      events.push({
        ...base,
        id: id('mine'),
        origin: 'fan',
        category: 'event',
        date: day(10),
        time: '13:00',
        title: '○○ 브랜드 팬사인회',
        place: '코엑스 ○홀',
        status: 'pending',
      });
    }
    return events;
  },
};
