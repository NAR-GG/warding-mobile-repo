'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { Button, CommonButton, ConfirmDialog } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { Sheet, useSnackBar } from '@/shared/ui';

import { deleteRating, saveRating } from '../api/saveRating';
import { laneIconPath } from '../lib/lane';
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
  const [pending, start] = useTransition();
  // 네이티브는 저장·삭제 실패를 `SnackBar` 로 알린다(시트는 이미 닫힌 뒤).
  const { snack, show } = useSnackBar();
  const lane = laneIconPath(position);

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
    setRating(myRating?.rating ?? 0);
    setComment(myRating?.comment ?? '');
    setOpen(true);
  }

  // 네이티브는 등록 버튼을 누르면 시트를 먼저 닫고 저장한다 — 실패는 스낵바다.
  function submit() {
    if (rating <= 0) return;
    setOpen(false);
    start(async () => {
      const ok = await saveRating(gameId, participantId, rating, comment);
      if (!ok) show(t('saveFailed'));
    });
  }

  function remove() {
    start(async () => {
      const ok = await deleteRating(gameId, participantId);
      setConfirmDelete(false);
      if (!ok) show(t('deleteFailed'));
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

      {/* 네이티브 `showModalBottomSheet` — 공용 `Sheet`(올라오기·끌어 닫기·배경 탭)에 평점 시트 모양만 덮는다. */}
      <Sheet open={open} onClose={() => setOpen(false)} label={t('sheetTitle')} className="rating-sheet">
        <div className="rating-sheet__card">
          {/* 헤더: 타이틀 + 닫기(24, narLine2). */}
          <div className="rating-sheet__head">
            <p className="rating-sheet__title">{t('sheetTitle')}</p>
            <button type="button" className="rating-sheet__close" aria-label={t('close')} onClick={() => setOpen(false)}>
              <span
                aria-hidden="true"
                style={{ maskImage: 'url(/icons/close.svg)', WebkitMaskImage: 'url(/icons/close.svg)' }}
              />
            </button>
          </div>

          <p className="rating-sheet__player">
            <span className="rating-sheet__name">{playerName.trim()}</span>
            {lane !== null ? (
              <img className="rating-sheet__lane" src={lane} alt="" />
            ) : (
              <span className="rating-sheet__lane rating-sheet__lane--none" aria-hidden="true" />
            )}
            <span className="rating-sheet__pos">{position}</span>
          </p>

          <div className="rating-sheet__stars">
            <StarInput value={rating} onChange={setRating} starSize={32} gap={4} />
          </div>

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
          <p className="rating-sheet__warning">{t('warning')}</p>

          <CommonButton variant="primary" onClick={submit} disabled={pending || rating <= 0}>
            {t('submit')}
          </CommonButton>
        </div>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        title={t('confirmTitle')}
        message={t('confirmMessage')}
        confirmLabel={t('confirmButton')}
        pending={pending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
      {snack}
    </>
  );
}
