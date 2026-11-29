/**
 * 기록 탭 "경기" 칩의 대회별 경기 기록 데이터 소스 경계.
 *
 * **백엔드 설계 전 — 서버 연동 시 이 소스만 교체한다.** 선수의 공식 경기 기록(챔피언·KDA·평점)을
 * 주는 엔드포인트가 아직 없어 지어내 호출하지 않는다. 솔랭 칩은 실제 `solo-rank` 응답을 쓴다.
 */
export type OfficialGame = {
  win: boolean;
  championName: string;
  opponent: string;
  /** 예: "10.27 · 스위스". */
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

export interface RecordSource {
  officialGames(playerId: number): Promise<OfficialSection[]>;
}

export const mockRecordSource: RecordSource = {
  officialGames: async () => [
    {
      title: 'WORLDS 2026',
      subtitle: null,
      games: [
        { win: true, championName: 'KSante', opponent: 'CFO', note: '10.27 · 스위스', kills: 4, deaths: 1, assists: 7, rating: 4.5 },
        { win: false, championName: 'Renekton', opponent: 'DK', note: '10.25 · 스위스', kills: 1, deaths: 3, assists: 2, rating: 2.8 },
        { win: true, championName: 'Rumble', opponent: 'LOS', note: '10.24 · 스위스', kills: 5, deaths: 2, assists: 6, rating: 4.1 },
      ],
    },
    {
      title: 'LCK 2026',
      subtitle: '정규 시즌',
      games: [
        { win: true, championName: 'Gnar', opponent: 'GEN', note: '08.30 · 결승', kills: 3, deaths: 2, assists: 9, rating: 4.3 },
      ],
    },
  ],
};

export const recordSource: RecordSource = mockRecordSource;
