'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { ConfirmDialog } from 'warding-ui';

import { deleteReview } from '../api/deleteReview';

/**
 * 리뷰 삭제 — 확인 후 지운다.
 *
 * **클라이언트 경계가 버튼 하나로 좁다.** 카드 본체는 서버 컴포넌트로
 * 남는다(목록 전체가 클라이언트가 되면 SSR 이득이 사라진다).
 *
 * 실패해도 화면은 그대로 두고 문구만 띄운다 — Dart 가 스낵바를 띄우는 자리다.
 */
export function DeleteReviewButton({
  gameId,
  participantId,
}: {
  gameId: string;
  participantId: number;
}) {
  const t = useTranslations('myReview');
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  function confirm() {
    start(async () => {
      const ok = await deleteReview(gameId, participantId);
      setOpen(false);
      // 성공하면 목록이 다시 그려지며 이 카드가 사라진다.
      if (!ok) setFailed(true);
    });
  }

  return (
    <>
      <button
        type="button"
        className="wd-cbtn wd-cbtn--compact wd-cbtn--text review-card__delete"
        onClick={() => {
          setFailed(false);
          setOpen(true);
        }}
      >
        {t('delete')}
      </button>

      {failed ? (
        <p className="review-card__error" role="alert">
          {t('deleteFailed')}
        </p>
      ) : null}

      {/* 문구는 Dart l10n 과 같은 값이다 (`deleteMyRatingConfirm`·
          `deleteMyRatingMessage`) — 같은 동작에 다른 말을 쓰지 않는다. */}
      <ConfirmDialog
        open={open}
        title={t('confirmTitle')}
        message={t('confirmMessage')}
        confirmLabel={t('confirmButton')}
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      />
    </>
  );
}
