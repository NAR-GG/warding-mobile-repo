'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { Button, CommonButton, ConfirmDialog } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';

import { deleteRating, saveRating } from '../api/saveRating';
import { StarInput } from './StarInput';

/** 한줄평 최대 길이. Dart `RatingCommentSheet._maxLength` 와 같다. */
const MAX_LENGTH = 150;

/**
 * 평점·한줄평 작성 — Flutter `rating_comment_sheet.dart` 의 웹 구현.
 *
 * **네이티브 바텀시트 대신 `<dialog>` 다.** 포커스 가둠·ESC·바깥 클릭을
 * 브라우저가 처리하고, 키보드가 올라올 때 시트를 밀어 올리는 것도
 * `env(keyboard-inset-height)` 없이 뷰포트가 알아서 한다.
 *
 * **비로그인이면 네이티브 로그인 화면을 연다** — 웹에 로그인 화면이 없다
 * (카카오·네이버 SDK 가 네이티브에 있다). 그래서 이 한 건만 브리지를 쓴다.
 */
export function RatingSheet({
  gameId,
  participantId,
  playerName,
  position,
  signedIn,
  rateable,
  myRating,
}: {
  gameId: string;
  participantId: number;
  playerName: string;
  position: string;
  signedIn: boolean;
  rateable: boolean;
  myRating: { rating: number; comment: string | null } | null;
}) {
  const t = useTranslations('playerRating');
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [rating, setRating] = useState(myRating?.rating ?? 0);
  const [comment, setComment] = useState(myRating?.comment ?? '');
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // 세트가 끝나기 전에는 작성할 수 없다. 버튼을 숨기지 않고 비활성으로
  // 두는 것은 Dart 와 같다 — 자리가 사라지면 레이아웃이 흔들린다.
  if (!rateable) {
    return (
      <p className="rating-sheet__closed">{t('closed')}</p>
    );
  }

  function openSheet() {
    if (!signedIn) {
      // 네이티브가 로그인 화면을 띄운다. 돌아오면 쿠키가 새로 심기고
      // 이 화면이 다시 로드된다.
      requestNavigate('login');
      return;
    }
    setFailed(null);
    setRating(myRating?.rating ?? 0);
    setComment(myRating?.comment ?? '');
    setOpen(true);
  }

  function submit() {
    if (rating <= 0) {
      setFailed(t('selectStars'));
      return;
    }
    start(async () => {
      const ok = await saveRating(gameId, participantId, rating, comment);
      if (ok) setOpen(false);
      else setFailed(t('saveFailed'));
    });
  }

  function remove() {
    start(async () => {
      const ok = await deleteRating(gameId, participantId);
      setConfirmDelete(false);
      if (!ok) setFailed(t('deleteFailed'));
    });
  }

  return (
    <>
      {/* 네이티브는 `NarButtonVariant.set1`(narDark300 회색, 전체 폭)이다 —
          그라데이션 버튼이 아니다. 양옆 10 도 Dart 와 같다. */}
      <div className="rating-sheet__actions">
        <Button variant="set1" onClick={openSheet}>
          {myRating ? t('edit') : t('leave')}
        </Button>
        {myRating ? (
          <button
            type="button"
            className="wd-cbtn wd-cbtn--compact wd-cbtn--text"
            onClick={() => setConfirmDelete(true)}
          >
            {t('remove')}
          </button>
        ) : null}
      </div>

      {failed !== null && !open ? (
        <p className="rating-sheet__error" role="alert">
          {failed}
        </p>
      ) : null}

      <dialog
        className="rating-sheet"
        open={open}
        aria-label={t('leave')}
      >
        <div className="rating-sheet__card">
          <p className="rating-sheet__player">
            {playerName}
            {position ? <span className="rating-sheet__pos">{position}</span> : null}
          </p>

          <StarInput value={rating} onChange={setRating} />

          <textarea
            className="rating-sheet__input"
            value={comment}
            maxLength={MAX_LENGTH}
            placeholder={t('placeholder')}
            onChange={(e) => setComment(e.target.value)}
          />
          <p className="rating-sheet__counter">
            {comment.length}
            <span>/{MAX_LENGTH}</span>
          </p>

          {failed !== null ? (
            <p className="rating-sheet__error" role="alert">
              {failed}
            </p>
          ) : null}

          <div className="rating-sheet__buttons">
            <button
              type="button"
              className="wd-cbtn wd-cbtn--compact wd-cbtn--text"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              {t('cancel')}
            </button>
            <CommonButton
              variant="primary"
              onClick={submit}
              disabled={pending}
            >
              {t('submit')}
            </CommonButton>
          </div>
        </div>
      </dialog>

      <ConfirmDialog
        open={confirmDelete}
        title={t('confirmTitle')}
        message={t('confirmMessage')}
        confirmLabel={t('confirmButton')}
        pending={pending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </>
  );
}
