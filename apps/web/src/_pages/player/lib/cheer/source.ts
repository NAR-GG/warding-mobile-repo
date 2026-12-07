/**
 * 선수 응원 데이터 소스 경계 — **백엔드 설계 전 — 서버 연동 시 이 소스만 교체.**
 *
 * 이번 주 응원 수·응원 랭킹·응원 한마디(작성·신고)는 아직 API 가 없다(spec '새로').
 * UI 는 [CheerSource] 만 보고, 지금은 예시 데이터를 돌려준다(spec '예시 데이터' 구분:
 * 응원 수·닉네임은 예시). 쓰기(응원·한마디 등록·삭제·신고)는 서버로 보내지 않고 클라이언트
 * 상태에만 반영한다.
 *
 * 이번 주 응원 수는 히어로의 "이번 주 응원 N" 과 **같은 소스**(`../hero/weeklyCheer`)에서 받는다 —
 * 한 화면의 두 곳이 서로 다른 숫자를 보이지 않게 하고, 서버 연동 때 한 군데만 바꾸게 한다.
 */
import { weeklyCheerSource } from '../hero/weeklyCheer';

import type { CheerData } from './types';

export interface CheerSource {
  load(input: { playerId: number; loggedIn: boolean; now: Date }): Promise<CheerData>;
}

export const mockCheerSource: CheerSource = {
  async load({ playerId, loggedIn, now }) {
    const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
    const id = (k: string) => `mock-${playerId}-${k}`;
    return {
      weeklyCount: await weeklyCheerSource.weeklyCheer(playerId),
      ranking: [
        { rank: 1, nickname: '탑신병자', count: 412, mine: false },
        { rank: 2, nickname: '도란바라기', count: 377, mine: false },
        { rank: 3, nickname: '크산테장인', count: 290, mine: false },
        ...(loggedIn ? [{ rank: 18, nickname: '나', count: 41, mine: true }] : []),
      ],
      messages: [
        { id: id('m1'), nickname: '도란바라기', text: 'MKOI전도 선봉 가자!!', createdAt: ago(10), likes: 12, mine: false },
        { id: id('m2'), nickname: '탑신병자', text: '스위스 3승 가즈아', createdAt: ago(60), likes: 31, mine: false },
        { id: id('m3'), nickname: '크산테장인', text: '오늘 폼 미쳤다 진짜', createdAt: ago(60 * 26), likes: 5, mine: false },
      ],
      messageTotal: 214,
    };
  },
};
