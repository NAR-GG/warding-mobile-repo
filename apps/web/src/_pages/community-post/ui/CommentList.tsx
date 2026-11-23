import { useTranslations } from 'next-intl';
import type { Comment } from 'warding-api';

import { cloudinaryScaled, timeAgo, type Translate } from '@/shared/lib';

/**
 * 댓글 목록 — Flutter `features/community/presentation/widgets/comment_tile.dart`
 * 의 웹 구현.
 *
 * **답글은 1단까지만 접는다.** `parentId` 는 항상 최상위 댓글을 가리키므로
 * (답글의 답글도 같은 층) 트리를 재귀로 그리지 않는다. 최상위 하나와 그에
 * 딸린 답글들을 평평하게 늘어놓고, 누구에게 한 말인지는 `@닉네임` 이 알린다.
 *
 * **지워진 댓글도 행을 남긴다.** 서버가 `status` 를 VISIBLE 이 아닌 값으로
 * 주면서 `body`·`author` 를 null 로 비운다 — 답글이 달린 댓글이 통째로
 * 사라지면 대화가 끊겨 읽을 수 없게 되기 때문이다.
 *
 * 서버가 **오래된 순**으로 준다. 대화가 위에서 아래로 읽히도록 그 순서를
 * 그대로 쓴다.
 */
export function CommentList({
  comments,
  onReply,
}: {
  comments: Comment[];
  /** 답글 대상을 고른다. 넘기지 않으면 답글 버튼을 그리지 않는다. */
  onReply?: (comment: Comment) => void;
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

  return (
    <ul className="comments">
      {roots.map((root) => (
        <li key={root.id}>
          <CommentRow comment={root} onReply={onReply} />
          {(replies.get(root.id) ?? []).map((reply) => (
            <CommentRow key={reply.id} comment={reply} isReply onReply={onReply} />
          ))}
        </li>
      ))}
    </ul>
  );
}

function CommentRow({
  comment,
  isReply = false,
  onReply,
}: {
  comment: Comment;
  isReply?: boolean;
  onReply?: (comment: Comment) => void;
}) {
  const t = useTranslations();
  const hidden = comment.status !== 'VISIBLE';

  return (
    <div className={isReply ? 'comment comment--reply' : 'comment'}>
      {hidden ? (
        <p className="comment__hidden">{hiddenLabel(comment.status, t)}</p>
      ) : (
        <>
          <div className="comment__head">
            <span className="comment__author">
              {/* 닉네임을 따로 감싼다 — `text-overflow: ellipsis` 는 블록
                  컨테이너의 인라인 콘텐츠에만 걸려서, flex 부모의 텍스트
                  노드에 직접 주면 잘리기만 하고 말줄임표가 안 나온다. */}
              <span className="comment__nickname">
                {comment.author?.nickname ?? t('community.deletedAuthor')}
              </span>
              {comment.author?.teamImageUrl ? (
                <img
                  className="comment__team"
                  src={cloudinaryScaled(comment.author.teamImageUrl, 26)}
                  alt=""
                  loading="lazy"
                />
              ) : null}
            </span>
            <span className="comment__time">
              {timeAgo(comment.createdAt, undefined, t)}
              {comment.edited ? ` · ${t('community.comment.edited')}` : ''}
            </span>
          </div>

          <p className="comment__body">
            {/* 답글이 누구에게 향하는지. 본문 앞에 붙는다(Dart 와 같다). */}
            {comment.mentionNickname === null ? null : (
              <span className="comment__mention">@{comment.mentionNickname} </span>
            )}
            {comment.body}
          </p>

          <div className="comment__foot">
            {/* 추천은 0 이면 그리지 않는다 — 목록 카드와 같은 판단이다. */}
            {comment.likeCount > 0 ? (
              <span className="comment__like">
                {t('community.comment.like', { count: comment.likeCount })}
              </span>
            ) : null}

            {/* 답글 버튼은 최상위·답글 양쪽에 둔다(Dart 와 같다). 답글에
                달아도 서버가 최상위에 붙이고 `@닉네임` 으로 대상을 남긴다. */}
            {onReply === undefined ? null : (
              <button
                type="button"
                className="comment__reply"
                onClick={() => onReply(comment)}
              >
                {t('community.comment.reply')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** 지워진 사유별 문구. 사유를 숨기면 왜 비었는지 알 수 없다. */
function hiddenLabel(status: Comment['status'], t: Translate): string {
  switch (status) {
    case 'DELETED':
      return t('community.comment.deleted');
    case 'BLOCKED':
      return t('community.comment.blocked');
    case 'HIDDEN':
      return t('community.comment.hidden');
    default:
      return '';
  }
}
