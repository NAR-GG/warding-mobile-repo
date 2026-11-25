'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { Button, CommonButton, ConfirmDialog, StarRating } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { cloudinaryScaled } from '@/shared/lib';
import { FadeImg, Sheet, useSnackBar } from '@/shared/ui';
import { Avatar } from '@/widgets/review-card';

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
  myProfileImageUrl,
  myTeamImageUrl,
  subscribed,
}: {
  gameId: string;
  participantId: number;
  playerName: string;
  position: string;
  signedIn: boolean;
  rateable: boolean;
  myRating: { rating: number; comment: string | null } | null;
  /** 내 댓글 카드에 그릴 내 프로필 이미지·응원팀 로고(없으면 기본 실루엣·회색 원). */
  myProfileImageUrl: string | null;
  myTeamImageUrl: string | null;
  /** 이 선수를 구독 중인가 — 평점이 없을 때 구독 유도 배너를 그린다. */
  subscribed: boolean;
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
      {/* 네이티브 `player_rating_screen.dart` 의 상태별 노출:
          내 평점 있음 → 내 댓글 카드 / 없음 + 구독 선수 → 구독 유도 배너 / 없음 → '평점 남기기' 버튼.
          세트가 끝나기 전(rateable false)에는 버튼·배너가 눌리지 않는다(`onPressed: null`). */}
      {myRating ? (
        <div className="rating-sheet__actions">
          <article className="my-comment">
            <header className="my-comment__head">
              <p className="my-comment__title">{t('myComment')}</p>
              <div className="my-comment__icons">
                <button type="button" className="my-comment__icon" aria-label={t('edit')} onClick={openSheet} disabled={!rateable}>
                  <img src="/icons/pencil.svg" alt="" />
                </button>
                <button
                  type="button"
                  className="my-comment__icon"
                  aria-label={t('remove')}
                  onClick={() => setConfirmDelete(true)}
                >
                  <img src="/icons/close.svg" alt="" />
                </button>
              </div>
            </header>
            <div className="my-comment__body">
              <div className="review-card__author">
                <Avatar url={myProfileImageUrl} size={32} className="my-comment__avatar" />
                <span className="review-card__nickname my-comment__name">{t('me')}</span>
                {myTeamImageUrl ? (
                  <FadeImg
                    className="review-card__badge"
                    src={cloudinaryScaled(myTeamImageUrl, 42)}
                    alt=""
                    aria-hidden="true"
                  />
                ) : (
                  <span className="review-card__badge review-card__badge--empty" />
                )}
              </div>
              <div className="my-comment__stars">
                <StarRating rating={myRating.rating} label={t('starLabel', { rating: myRating.rating })} />
              </div>
              {myRating.comment ? <p className="my-comment__text">{myRating.comment}</p> : null}
            </div>
          </article>
        </div>
      ) : subscribed ? (
        <div className="sub-banner">
          <div className="sub-banner__text">
            <p className="sub-banner__eyebrow">{t('subscribedPlayer')}</p>
            <p className="sub-banner__line">
              <b>{playerName.trim()}</b>
              {t('leaveRatingForPlayer')}
            </p>
          </div>
          <div className="sub-banner__btn">
            <Button variant="set1" onClick={openSheet} disabled={!rateable}>
              {t('leave')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="rating-sheet__actions">
          <Button variant="set1" onClick={openSheet} disabled={!rateable}>
            {t('leave')}
          </Button>
        </div>
      )}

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
