'use client';

import { useTranslations } from 'next-intl';

import { useSpoiler } from './SpoilerScope';

/**
 * 점수 칸. 네이티브 `_SpoilerOverlay` 규칙을 그대로 따른다 — 스포방지가 켜져 있고 이 카드를
 * 아직 안 열었으면 **실제 점수를 DOM 에 두지 않고** 0:0 더미를 흐리게 깔아 탭을 받는다
 * (흐림만으로는 숫자가 비친다). 네이티브는 예정·진행 중·종료를 가리지 않고 모든 카드의 점수 칸에
 * 건다(예정 경기도 가림막 → 탭하면 0 : 0).
 */
/**
 * 알려진 한계: 가린 점수도 하이드레이션 payload 에는 실려 있다(페이지 소스에서 읽힌다).
 * 스포일러 방지가 막으려는 것은 **화면에 우연히 보이는 것**이라 이를 받아들였다 —
 * 막으려면 공개 때마다 서버 액션으로 점수를 다시 받아야 해서 요청이 늘고 깜빡인다.
 */
export function MatchScore({
  matchId,
  home,
  away,
  live = false,
  scheduled = false,
}: {
  matchId: string;
  home: number;
  away: number;
  /** 진행 중 — 이기는 쪽만 빨강이고 나머지는 흰색(네이티브 `_LiveScore`). */
  live?: boolean;
  /** 아직 시작 전 — 공개해도 `0 : 0` 이고 이긴 쪽 강조는 없다. */
  scheduled?: boolean;
}) {
  const t = useTranslations('schedule');
  const { enabled, revealed, reveal } = useSpoiler();
  const hidden = enabled && !revealed.has(matchId);

  if (hidden) {
    return (
      <button type="button" className="sc-score sc-score--hidden" onClick={() => reveal(matchId)}>
        <span className="sc-score__dummy" aria-hidden>
          <i>0</i>
          <i>:</i>
          <i>0</i>
        </span>
        <span className="sc-score__hint">
          <b>{t('spoilerBlock')}</b>
          <em>{t('clickToSeeScore')}</em>
        </span>
      </button>
    );
  }
  const win = (self: number, other: number) => (!scheduled && self > other ? ' sc-score__n--win' : '');
  return (
    <span className={`sc-score${live ? ' sc-score--live' : ''}`}>
      <b className={`sc-score__n${win(home, away)}`}>{home}</b>
      <i>:</i>
      <b className={`sc-score__n${win(away, home)}`}>{away}</b>
    </span>
  );
}
