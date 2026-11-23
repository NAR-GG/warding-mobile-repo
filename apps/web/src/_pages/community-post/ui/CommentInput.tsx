'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Comment } from 'warding-api';

import { commentAction } from '../api/actions';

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
export function CommentInput({
  postId,
  replyTo = null,
  onCancelReply,
  onDone,
}: {
  postId: number;
  replyTo?: Comment | null;
  onCancelReply?: () => void;
  onDone?: () => void;
}) {
  const t = useTranslations('community');
  const router = useRouter();
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const ready = text.trim() !== '' && !pending;

  async function onSubmit() {
    if (!ready) return;

    setPending(true);
    setNotice(null);

    const r = await commentAction(postId, text, replyTo?.id);
    setPending(false);

    if (r.kind === 'unauthorized') {
      setNotice(t('loginRequired'));
      return;
    }
    if (r.kind === 'failed') {
      setNotice(t('comment.submitFailed'));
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
