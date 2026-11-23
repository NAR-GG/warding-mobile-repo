'use client';

import { useTranslations } from 'next-intl';

import { useSpoiler } from './SpoilerScope';

/**
 * 점수 칸. 네이티브 `_SpoilerOverlay` 규칙을 따른다 — 스포방지가 켜져 있고 이 카드를
 * 아직 안 열었으면 **실제 점수를 DOM 에 두지 않고** 0:0 더미를 흐리게 깔아 탭을 받는다
 * (흐림만으로는 숫자가 비친다). 진행 중·종료 카드가 대상이다 — 네이티브는 점수 칸 전체에 걸지만
 * 예정 경기는 점수 자체가 없어 가릴 것이 없으므로 웹은 건너뛴다.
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
  label,
}: {
  matchId: string;
  home: number;
  away: number;
  /** 점수를 안 보여 주는 상태(예정)의 표시. 없으면 점수를 그린다. */
  label?: string;
}) {
  const t = useTranslations('schedule');
  const { enabled, revealed, reveal } = useSpoiler();
  // 점수가 없는 카드(예정)는 가릴 게 없다.
  const hidden = label === undefined && enabled && !revealed.has(matchId);

  if (hidden) {
    return (
      <button type="button" className="sc-score sc-score--hidden" onClick={() => reveal(matchId)}>
        <span className="sc-score__dummy" aria-hidden>
          0 : 0
        </span>
        <span className="sc-score__hint">{t('spoilerBlock')}</span>
      </button>
    );
  }
  return <span className="sc-score">{label ?? `${home} : ${away}`}</span>;
}
