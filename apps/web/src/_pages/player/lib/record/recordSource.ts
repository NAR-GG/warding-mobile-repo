import type { PlayerWorlds } from 'warding-api';

/**
 * 기록 탭 "경기" 칩의 대회별 경기 기록 — 실제 `GET /api/mobile/players/{id}/worlds` 의 `games`(세트별 기록)를
 * 화면 모양으로 바꾼다.
 *
 * **월즈 한 대회만 나온다.** 선수의 LCK 등 다른 대회 기록을 주는 엔드포인트는 아직 없어(2026-12-07 스펙 기준)
 * 지어내지 않는다 — 생기면 섹션을 더한다. 솔랭 칩은 `solo-rank` 응답을 쓴다.
 */
export type OfficialGame = {
  /** 세트 id — 목록 key. */
  id: number;
  win: boolean;
  championName: string;
  championImageUrl: string | null;
  opponent: string;
  /** 예: "10.27 · 스위스". 스테이지를 모르면 날짜만. */
  note: string;
  kills: number;
  deaths: number;
  assists: number;
  /** 경기 평점. 없으면 "-". */
  rating: number | null;
};

export type OfficialSection = {
  title: string;
  /** 부제가 있으면 그것, 없으면 전적("3경기 · 2승 1패")을 화면이 계산한다. */
  subtitle: string | null;
  games: OfficialGame[];
};

/** `offset` 분을 더한 벽시계의 월·일·연. 서버(UTC)와 브라우저가 같은 값을 내도록 UTC 필드로 읽는다. */
function wall(d: Date, offsetMinutes: number) {
  const s = new Date(d.getTime() + offsetMinutes * 60_000);
  return { year: s.getUTCFullYear(), month: s.getUTCMonth() + 1, day: s.getUTCDate() };
}

const two = (n: number) => String(n).padStart(2, '0');

/** 월즈 응답 → 기록 탭 섹션. 세트가 없으면 빈 배열(화면이 "기록 없음"을 그린다). */
export function toOfficialSections(worlds: PlayerWorlds | null, utcOffset: number): OfficialSection[] {
  if (worlds === null || worlds.games.length === 0) return [];
  const newest = worlds.games.find((g) => g.playedAt !== null)?.playedAt ?? null;
  const year = newest === null ? null : wall(newest, utcOffset).year;
  return [
    {
      title: year === null ? 'WORLDS' : `WORLDS ${year}`,
      subtitle: null,
      games: worlds.games.map((g) => {
        const date = g.playedAt === null ? null : wall(g.playedAt, utcOffset);
        const day = date === null ? null : `${two(date.month)}.${two(date.day)}`;
        const note = [day, g.stage].filter((x): x is string => x !== null && x !== '').join(' · ');
        return {
          id: g.gameId,
          win: g.win,
          championName: g.championName,
          championImageUrl: g.championImageUrl,
          // 해외 팀은 코드가 없기도 하다 — 이름으로 그린다.
          opponent: g.opponentTeamCode ?? g.opponentTeamName ?? '-',
          note,
          kills: g.kills,
          deaths: g.deaths,
          assists: g.assists,
          rating: g.rating,
        };
      }),
    },
  ];
}
