import { API_HOST } from 'warding-api/server';

import { loadMyPlayers, loadWorldsSolo } from '../api/load';
import { MyPlayersStage } from './MyPlayersStage';

/**
 * 내 선수(구독 전체) — 스무 번째 웹뷰 전환 화면. 홈 "구독 N명 전체"의 목적지다.
 *
 * **로그인 필수다**(실측 2026-11-24, 구독 목록·내 솔랭 모두 무인증 401). 비회원·조회
 * 실패는 구독 0명으로 그린다 — 네이티브가 그렇다(spec: 로딩·에러 상태를 그리지 않는다).
 * 사용자마다 달라 캐시하지 않는다.
 */
export async function MyPlayersPage() {
  const now = new Date();
  const data = await loadMyPlayers(now);
  return (
    <MyPlayersStage
      worlds={false}
      initialPlayers={data.players}
      solo={data.solo}
      today={data.today}
      host={API_HOST}
      initialNow={now}
      loggedIn={data.loggedIn}
    />
  );
}

/**
 * 월즈 솔랭 — 같은 화면 코드에 "전체/구독 선수" 탭·구독 벨·선수 시트가 붙는다.
 *
 * **비회원 조회가 열려 있다**(실측 2026-11-24, HTTP 200). 명단은 오고 구독 표시만
 * 전부 꺼져 있으며, 구독을 시도하면 로그인으로 보낸다.
 */
export async function WorldsSoloPage() {
  const now = new Date();
  const data = await loadWorldsSolo(now);
  return (
    <MyPlayersStage
      worlds
      initialPlayers={data.players}
      solo={data.solo}
      today={data.today}
      host={API_HOST}
      initialNow={now}
      loggedIn={data.loggedIn}
    />
  );
}
