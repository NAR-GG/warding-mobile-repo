// 선수 일정 목 — `GET /api/mobile/players/{id}/schedule`, `POST .../schedule-reports`.
//
// 날짜가 "오늘" 기준 상대값이라 녹화본(`recorded/`)으로는 못 한다(`keyOf` 가 날짜를 눕혀도 응답 안의 날짜는 고정이다).
// 응답 모양은 실서버(2026-12-08, 선수 339 의 LEC 경기)와 스펙(`ScheduleItem`)을 따른다 — 경기는 실제 응답 그대로,
// 팬 일정은 스펙만 보고 만든 예시다(실서버에는 아직 팬 일정이 없다).
// 기간은 서버처럼 `to - from ≤ 62` 가 아니면 400 으로 돌려 웹이 상한을 넘기지 않는지 본다(실측: 63일째 400).

const KST_MS = 9 * 3_600_000;
const DAY_MS = 86_400_000;
const kstDay = (offsetDays) => new Date(Date.now() + KST_MS + offsetDays * DAY_MS).toISOString().slice(0, 10);

const TEAM = (code, name) => ({ code, name, img: `https://static.example.test/teams/${code}.png` });

const matchItem = (id, offsetDays, time, title, blue, red) => ({
  type: 'MATCH',
  id,
  date: kstDay(offsetDays),
  time,
  title,
  category: 'LEC',
  place: null,
  sourceUrl: null,
  status: 'unstarted',
  match: {
    blueTeamCode: blue.code,
    blueTeamName: blue.name,
    blueTeamImageUrl: blue.img,
    redTeamCode: red.code,
    redTeamName: red.name,
    redTeamImageUrl: red.img,
  },
});

const fanItem = (id, offsetDays, time, title, category, extra = {}) => ({
  type: 'FAN',
  id,
  date: kstDay(offsetDays),
  time,
  title,
  category,
  place: null,
  sourceUrl: 'https://example.com/notice',
  status: 'APPROVED',
  match: null,
  ...extra,
});

const CATEGORY = { BROADCAST: 1, FANMEET: 1, FAN_SUPPORT: 1, COLLAB: 1, INTERVIEW: 1 };

/** 테스트 사이에 초기화되는 제보 저장소 — `store` 는 routes.mjs 의 `state` 에 얹힌다. */
export function handleSchedule({ method, path, query, body, loggedIn }, store) {
  const m = /^\/api\/mobile\/players\/(\d+)\/schedule(-reports)?$/.exec(path);
  if (!m) return null;
  store.reports ??= [];

  if (m[2]) {
    if (method !== 'POST') return { status: 405, body: { message: 'method' } };
    if (!loggedIn) return { status: 401, body: { message: 'unauthorized' } };
    const b = body ?? {};
    const valid =
      typeof b.category === 'string' &&
      b.category in CATEGORY &&
      typeof b.title === 'string' &&
      b.title.trim() !== '' &&
      /^\d{4}-\d{2}-\d{2}$/.test(b.date ?? '') &&
      /^https?:\/\//.test(b.sourceUrl ?? '') &&
      (b.time === undefined || /^\d{2}:\d{2}$/.test(b.time));
    if (!valid) return { status: 400, body: { status: 400, code: 'INVALID_INPUT_VALUE' } };
    store.reports.push({
      type: 'FAN',
      id: `r${store.reports.length + 1}`,
      date: b.date,
      time: b.time ?? null,
      title: b.title,
      category: b.category,
      place: b.place ?? null,
      sourceUrl: b.sourceUrl,
      status: 'PENDING',
      match: null,
    });
    return { status: 201, body: undefined };
  }

  if (method !== 'GET') return { status: 405, body: { message: 'method' } };
  const from = query.get('from') ?? kstDay(0);
  const to = query.get('to') ?? kstDay(28);
  const span = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;
  if (!Number.isFinite(span) || span < 0 || span > 62) {
    return { status: 400, body: { status: 400, code: 'INVALID_INPUT_VALUE' } };
  }

  const items = [
    matchItem('m1', 2, '17:00', '1주 차 | MKOI vs KC', TEAM('MKOI', 'Movistar KOI'), TEAM('KC', 'Karmine Corp')),
    fanItem('f1', 3, '14:00', '월즈 응원 상영회', 'FAN_SUPPORT', { place: '홍대 상영관' }),
    fanItem('f2', 8, '20:00', '방송 게스트 출연', 'BROADCAST'),
    fanItem('f3', 40, '15:00', '시즌 개막 팬 페스티벌', 'FANMEET'),
    fanItem('f4', -6, '13:00', '팬 사인회', 'FANMEET'),
    ...(loggedIn ? [fanItem('f5', 10, '13:00', '브랜드 팬사인회', 'FANMEET', { status: 'PENDING' })] : []),
    ...(loggedIn ? store.reports : []),
  ].filter((i) => i.date >= from && i.date <= to);
  return { status: 200, body: { from, to, items } };
}
