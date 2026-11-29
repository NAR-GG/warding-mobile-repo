/**
 * 히어로 메타 줄 "이번 주 응원 N" 의 데이터 소스 경계.
 *
 * **백엔드 설계 전 — 서버 연동 시 이 소스만 교체한다.** spec "필요한 API" 표의 '이번 주 응원 수
 * (상시 + 솔랭 적립)' 는 아직 엔드포인트가 없어서 지어내 호출하지 않는다. UI 는 이 인터페이스만 본다.
 * 응원 수는 spec 의 '예시 데이터' 구분에 든다.
 */
export interface WeeklyCheerSource {
  weeklyCheer(playerId: number): Promise<number>;
}

/** 목 구현 — 선수 id 로 정해지는 값이라 새로고침해도 같고 서버·클라이언트가 어긋나지 않는다. */
export const mockWeeklyCheerSource: WeeklyCheerSource = {
  weeklyCheer: async (playerId) => 1200 + ((playerId * 7919) % 9800),
};

export const weeklyCheerSource: WeeklyCheerSource = mockWeeklyCheerSource;
