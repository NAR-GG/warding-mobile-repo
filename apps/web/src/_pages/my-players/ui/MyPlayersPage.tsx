import { API_HOST } from 'warding-api/server';

import { AuthRecover } from '@/shared/auth';

import { loadMyPlayers } from '../api/load';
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
  const stage = (
    <MyPlayersStage
      initialPlayers={data.players}
      solo={data.solo}
      host={API_HOST}
      initialNow={now}
    />
  );
  if (data.status === 'ok') return stage;
  return <AuthRecover reason={data.status === 'guest' ? 'missing' : 'rejected'}>{stage}</AuthRecover>;
}
