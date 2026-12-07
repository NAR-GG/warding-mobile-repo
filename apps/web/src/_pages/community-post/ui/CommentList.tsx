'use client';

import { useTranslations } from 'next-intl';
import type { Comment } from 'warding-api';

import { cloudinaryScaled, timeAgo, useUtcOffset, type Translate } from '@/shared/lib';

/**
 * 댓글 목록 — Flutter `features/community/presentation/widgets/comment_tile.dart`
 * 와 `post_detail_screen.dart` 의 `_thread` 의 웹 구현.
 *
 * **답글은 1단까지만 접는다.** `parentId` 는 항상 최상위 댓글을 가리키므로
 * (답글의 답글도 같은 층) 트리를 재귀로 그리지 않는다. 최상위 하나와 그에
 * 딸린 답글들을 평평하게 늘어놓고, 누구에게 한 말인지는 `@닉네임` 이 알린다.
 * **답글은 기본으로 접혀 있고** "답글 N개" 줄로 펼친다(Dart `ReplyToggle`).
 *
 * **지워진 댓글도 행을 남긴다.** 서버가 `status` 를 VISIBLE 이 아닌 값으로
 * 주면서 `body`·`author` 를 null 로 비운다 — 답글이 달린 댓글이 통째로
 * 사라지면 대화가 끊겨 읽을 수 없게 되기 때문이다.
 *
 * 서버가 **오래된 순**으로 준다. 대화가 위에서 아래로 읽히도록 그 순서를
 * 그대로 쓴다.
 */
export type CommentLike = { liked: boolean; likeCount: number };

export function CommentList({
  comments,
  expanded,
  likes,
  onToggle,
  onLike,
  onReply,
  onMore,
}: {
  comments: Comment[];
  /** 답글을 펼친 최상위 댓글 id. */
  expanded: ReadonlySet<number>;
  /** 이 화면에서 누른 추천 — 서버 값으로 덮어쓴 것. */
  likes: ReadonlyMap<number, CommentLike>;
  onToggle: (rootId: number) => void;
  onLike: (comment: Comment) => void;
  onReply: (comment: Comment) => void;
  onMore: (comment: Comment) => void;
}) {
  const t = useTranslations('community.comment');
  if (comments.length === 0) {
    return <p className="comments__empty">{t('empty')}</p>;
  }

  // 최상위 → 그 답글 순으로 늘어놓는다. 서버 순서(오래된 순)를 각 묶음
  // 안에서도 유지한다.
  const replies = new Map<number, Comment[]>();
  for (const c of comments) {
    if (c.parentId === null) continue;
    const bucket = replies.get(c.parentId);
    if (bucket === undefined) replies.set(c.parentId, [c]);
    else bucket.push(c);
  }

  const roots = comments.filter((c) => c.parentId === null);
  const row = (c: Comment, isReply: boolean) => (
    <CommentRow
      key={c.id}
      comment={c}
      isReply={isReply}
      like={likes.get(c.id)}
      onLike={onLike}
      onReply={onReply}
      onMore={onMore}
    />
  );

  return (
    <ul className="comments">
      {roots.map((root) => {
        const rs = replies.get(root.id) ?? [];
        const open = expanded.has(root.id);
        return (
          <li key={root.id}>
            {row(root, false)}
            {rs.length === 0 ? null : (
              <>
                <button
                  type="button"
                  className="comment__toggle"
                  aria-expanded={open}
                  onClick={() => onToggle(root.id)}
                >
                  <ChevronIcon up={open} />
                  {t('replyCount', { count: rs.length })}
                </button>
                {open ? rs.map((r) => row(r, true)) : null}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CommentRow({
  comment,
  isReply,
  like,
  onLike,
  onReply,
  onMore,
}: {
  comment: Comment;
  isReply: boolean;
  like: CommentLike | undefined;
  onLike: (comment: Comment) => void;
  onReply: (comment: Comment) => void;
  onMore: (comment: Comment) => void;
}) {
  const t = useTranslations();
  const utcOffset = useUtcOffset();
  const hidden = comment.status !== 'VISIBLE';
  const cls = isReply ? 'comment comment--reply' : 'comment';

  if (hidden) {
    // 실제 행과 같은 골격에 색만 죽인다(Dart `_Placeholder`).
    return (
      <div className={cls}>
        <img className="comment__avatar" src="/images/person.png" alt="" />
        <p className="comment__hidden">{hiddenLabel(comment.status, t)}</p>
      </div>
    );
  }

  const liked = like?.liked ?? comment.liked;
  const likeCount = like?.likeCount ?? comment.likeCount;
  const avatar = comment.author?.profileImageUrl;

  return (
    <div className={cls}>
      <img
        className="comment__avatar"
        src={avatar ? cloudinaryScaled(avatar, 56) : '/images/person.png'}
        alt=""
        loading="lazy"
      />
      <div className="comment__main">
        <div className="comment__head">
          <span className={comment.mine ? 'comment__author comment__author--mine' : 'comment__author'}>
            {/* 닉네임을 따로 감싼다 — `text-overflow: ellipsis` 는 블록
                컨테이너의 인라인 콘텐츠에만 걸려서, flex 부모의 텍스트
                노드에 직접 주면 잘리기만 하고 말줄임표가 안 나온다. */}
            <span className="comment__nickname">
              {comment.author?.nickname ?? t('community.deletedAuthor')}
            </span>
            {comment.author?.teamId != null ? (
              comment.author.teamImageUrl ? (
                <img
                  className="comment__team"
                  src={cloudinaryScaled(comment.author.teamImageUrl, 26)}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <span className="comment__team" />
              )
            ) : null}
          </span>
          <button
            type="button"
            className="comment__more"
            aria-label={t('community.more.report')}
            onClick={() => onMore(comment)}
          >
            <span className="comment__dots" />
          </button>
        </div>

        <p className="comment__body">
          {/* 답글이 누구에게 향하는지. 본문 앞에 붙는다(Dart 와 같다). */}
          {comment.mentionNickname === null ? null : (
            <span className="comment__mention">@{comment.mentionNickname} </span>
          )}
          {comment.body}
        </p>

        <div className="comment__foot">
          <span className="comment__time">
            {timeAgo(comment.createdAt, undefined, t, utcOffset)}
            {comment.edited ? ` · ${t('community.comment.edited')}` : ''}
          </span>
          <button
            type="button"
            className={liked ? 'comment__like is-active' : 'comment__like'}
            aria-pressed={liked}
            onClick={() => onLike(comment)}
          >
            <ThumbIcon filled={liked} />
            {likeCount}
          </button>
          <button type="button" className="comment__reply" onClick={() => onReply(comment)}>
            {t('community.comment.reply')}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChevronIcon({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** `thumb-up.svg` / `thumb-up-filled.svg` 와 같은 모양(인라인 — 자산 왕복을 줄인다). */
function ThumbIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} aria-hidden="true">
      <path
        d="M7 22h11a2 2 0 0 0 2-1.6l1.3-7A2 2 0 0 0 19.3 11H14l.8-4a2 2 0 0 0-2-2.4l-.4 1.2L8.5 11M7 22H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3m0 11V11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 지워진 사유별 문구. 사유를 숨기면 왜 비었는지 알 수 없다. */
function hiddenLabel(status: Comment['status'], t: Translate): string {
  switch (status) {
    case 'DELETED':
      return t('community.comment.deleted');
    case 'BLOCKED':
      return t('community.comment.blocked');
    default:
      return t('community.comment.hidden');
  }
}
