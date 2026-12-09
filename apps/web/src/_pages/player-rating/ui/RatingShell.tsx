'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import { DetailHeader, Sheet } from 'warding-ui';

import { goBack, setBackOverride } from '@/shared/bridge';

import { selectSetAction } from '../api/ratingActions';

/** 세트 선택 항목. 경기 상세에서 들어올 때만 목록이 있다(`?match=`). */
export type RatingSetOption = { order: number; gameId: string };

/**
 * 선수 평점 화면 틀 — 헤더(+ 세트 드롭다운)와 본문.
 *
 * Dart `PlayerRatingScreen` 의 헤더 `trailing: NarDropdown(round)` 와 `_showSetSheet` 다.
 * 드롭다운은 **세트 목록이 없어도(홈·내 평점에서 들어올 때) 그려진다** — 네이티브도
 * `initialSet` 이 비어 있으면 빈 알약만 보이고 눌러도 아무 일이 없다(`sets.isEmpty`).
 *
 * 세트를 고르면 그 세트의 평점 목록에서 같은 선수(`playerId`)의 `participantId` 를 찾아
 * 그 URL 로 바꾼다(`router.replace` — 서버가 상세를 다시 그린다). 기록이 없거나 요청이
 * 실패하면 본문 자리에 안내 문구를 둔다(네이티브 `_error`).
 */
export function RatingShell({
  sets,
  currentOrder,
  matchId,
  playerId,
  backToMatch,
  children,
}: {
  sets: RatingSetOption[];
  currentOrder: number | null;
  matchId: string | null;
  playerId: number;
  backToMatch: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('playerRating');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!backToMatch || matchId === null) return;
    setBackOverride(() => router.replace(`/match/${matchId}`));
    return () => setBackOverride(null);
  }, [backToMatch, matchId, router]);

  const shown = picked ?? currentOrder;
  const label = shown === null ? '' : t('setLabel', { order: shown });

  async function select(order: number) {
    setOpen(false);
    if (order === shown) return;
    const game = sets.find((s) => s.order === order);
    if (game === undefined || matchId === null) return;
    setPicked(order);
    setError(null);
    const r = await selectSetAction(game.gameId, playerId);
    if (r.kind === 'noRecord') {
      setError(t('noPlayerRecordInSet'));
      return;
    }
    if (r.kind === 'failed') {
      setError(t('setRatingLoadFailed'));
      return;
    }
    router.replace(`/rating/${encodeURIComponent(game.gameId)}/${r.participantId}?match=${matchId}&set=${order}${backToMatch ? '&from=home' : ''}`);
  }

  return (
    <>
      <DetailHeader
        title={t('title')}
        onBack={goBack}
        trailing={
          <button
            type="button"
            className="pr-set"
            aria-label={t('selectSet')}
            aria-haspopup="dialog"
            onClick={() => {
              if (sets.length > 0) setOpen(true);
            }}
          >
            <span className="pr-set__label">{label}</span>
            <img className="pr-set__chev" src="/icons/chevron-down.svg" alt="" aria-hidden="true" />
          </button>
        }
      />

      {error !== null ? <p className="activity-empty">{error}</p> : children}

      <Sheet open={open} onClose={() => setOpen(false)} label={t('selectSet')}>
        <ul className="pr-setlist">
          {sets.map((s) => (
            <li key={s.order}>
              <button
                type="button"
                className={`pr-setlist__item${s.order === shown ? ' is-on' : ''}`}
                onClick={() => void select(s.order)}
              >
                {t('setLabel', { order: s.order })}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
