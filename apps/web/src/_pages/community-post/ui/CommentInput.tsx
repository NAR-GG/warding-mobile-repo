'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Comment } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';

import { commentAction, updateCommentAction } from '../api/actions';

/**
 * 댓글 입력 바 — Flutter `post_detail_screen.dart` 의 `_inputBar`.
 *
 * **화면 하단에 고정한다.** 네이티브는 키보드가 올라오면 Scaffold 가 본문을
 * 줄여 바를 밀어 올리는데, 웹뷰에서는 `position: sticky` 로 같은 모양을 낸다.
 *
 * **등록 후 페이지를 다시 받는다**(`router.refresh()`). 새 댓글을 직접 끼워
 * 넣지 않는 이유는 서버가 멘션 대상과 답글 위치를 정하기 때문이다 — 앱이
 * 추측해 그리면 새로고침했을 때 자리가 달라진다.
 *
 * **답글 대상이 있으면 입력창 위에 띄운다.** Dart 와 같은 이유다 — 안 그러면
 * 답글 버튼을 눌렀는지 아닌지가 화면에 남지 않는다.
 */
/**
 * 포커스를 얻으면 키보드가 올라온 뒤(320ms) 맨 아래로 부드럽게 붙인다(250ms) — Dart
 * `_scrollToBottomAfterKeyboard`. 키보드가 올라오며 본문 영역이 줄어든 뒤의 기준으로 가야 중간에 멈추지 않는다.
 */
function scrollToBottomAfterKeyboard(): void {
  window.setTimeout(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  }, 320);
}

export function CommentInput({
  postId,
  replyTo = null,
  editing = null,
  onCancelReply,
  onCancelEdit,
  onDone,
  onFailed,
}: {
  postId: number;
  replyTo?: Comment | null;
  /** 수정 중인 내 댓글. 있으면 본문을 채우고 등록이 수정 요청이 된다. */
  editing?: Comment | null;
  onCancelReply?: () => void;
  onCancelEdit?: () => void;
  onDone?: () => void;
  /** 쓰기 실패 — 하단 스낵바로 알린다(Dart `SnackBar`). */
  onFailed?: () => void;
}) {
  const t = useTranslations('community');
  const router = useRouter();
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // 수정 모드로 들어오면 기존 본문을 채운다(Dart `_startEditComment`).
  useEffect(() => {
    if (editing !== null) setText(editing.body ?? '');
  }, [editing]);

  const ready = text.trim() !== '' && !pending;

  async function onSubmit() {
    if (!ready) return;

    setPending(true);
    setNotice(null);

    const r =
      editing !== null
        ? await updateCommentAction(postId, editing.id, text)
        : await commentAction(postId, text, replyTo?.id);
    setPending(false);

    if (r.kind === 'unauthorized') {
      // 네이티브는 로그인 화면으로 보낸다.
      requestNavigate('login');
      return;
    }
    if (r.kind === 'failed') {
      onFailed?.();
      return;
    }

    setText('');
    onDone?.();
    // 서버가 그린 목록을 다시 받는다 — 멘션·답글 위치가 서버 몫이다.
    router.refresh();
  }

  return (
    <div className="comment-input">
      {notice === null ? null : (
        <p className="comment-input__notice">{notice}</p>
      )}

      {/* 수정 중 표시(Dart `communityEditingComment`). */}
      {editing === null ? null : (
        <div className="comment-input__reply-to">
          <span className="comment-input__reply-label">{t('comment.editing')}</span>
          <button
            type="button"
            className="comment-input__reply-cancel"
            onClick={() => {
              setText('');
              onCancelEdit?.();
            }}
            aria-label={t('comment.cancelReply')}
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {/* 답글 대상. 없으면 최상위 댓글을 쓰는 것이다. */}
      {replyTo === null ? null : (
        <div className="comment-input__reply-to">
          <span className="comment-input__reply-label">
            {t('comment.replyingTo', {
              nickname: replyTo.author?.nickname ?? t('deletedAuthor'),
            })}
          </span>
          <button
            type="button"
            className="comment-input__reply-cancel"
            onClick={onCancelReply}
            aria-label={t('comment.cancelReply')}
          >
            <CloseIcon />
          </button>
        </div>
      )}

      <div className="comment-input__row">
        <textarea
          className="comment-input__field"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('comment.placeholder')}
          rows={1}
          // 웹뷰에서 자동 대문자·교정은 한국어 입력을 망친다.
          autoCapitalize="off"
          autoCorrect="off"
          onFocus={scrollToBottomAfterKeyboard}
        />
        <button
          type="button"
          className="comment-input__submit"
          onClick={onSubmit}
          disabled={!ready}
        >
          {pending ? t('comment.submitting') : t('comment.submit')}
        </button>
      </div>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
