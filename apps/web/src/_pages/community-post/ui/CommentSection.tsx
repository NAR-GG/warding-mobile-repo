'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import type { Comment } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { useDismissKeyboard } from '@/shared/lib';
import { useSnack } from '@/shared/ui';

import {
  blockAction,
  commentLikeAction,
  deleteCommentAction,
  moreCommentsAction,
  reportAction,
} from '../api/actions';
import { CommentInput } from './CommentInput';
import { CommentList, type CommentLike } from './CommentList';
import { MoreSheet, ReportSheet, type MoreAction } from './PostMenus';

/**
 * 댓글 목록 + 입력창.
 *
 * **둘을 한 컴포넌트가 감싸는 이유는 답글·수정 대상을 공유해야 해서다.** 목록에서
 * "답글" 을 누르면 입력창 위에 "N님에게 답글" 이 뜨고, 등록할 때 그 id 가
 * `replyToCommentId` 로 나간다. 내 댓글의 `⋯ → 수정하기` 는 입력창을 수정 모드로 바꾼다.
 *
 * **목록 자체는 서버가 그린 것을 받는다**(props 로 받은 배열을 다시 그린다). 핸들러가
 * 클라이언트여야 해서 목록도 클라이언트로 내려왔다 — 서버 컴포넌트에서 `onClick` 을
 * 넘기면 런타임에 터진다.
 *
 * 쓰기 실패는 인라인 문구가 아니라 하단 스낵바로 알린다(네이티브 `SnackBar` 와 같다).
 */
export function CommentSection({
  postId,
  comments,
  nextCursor,
  commentCount,
  loggedIn,
}: {
  postId: number;
  comments: Comment[];
  nextCursor: number | null;
  commentCount: number;
  loggedIn: boolean;
}) {
  // 빈 곳 탭·스크롤로 키보드를 내린다(네이티브와 같은 동작).
  useDismissKeyboard();

  const t = useTranslations('community');
  const router = useRouter();
  const snack = useSnack();

  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [editing, setEditing] = useState<Comment | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [likes, setLikes] = useState<ReadonlyMap<number, CommentLike>>(new Map());
  const [extra, setExtra] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<number | null>(nextCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [menu, setMenu] = useState<Comment | null>(null);
  const [report, setReport] = useState<Comment | null>(null);

  // 서버가 다시 그린 목록(등록·수정·삭제 뒤 `revalidatePath`)이 앞의 것을 대신한다.
  const seen = new Set(comments.map((c) => c.id));
  const all = [...comments, ...extra.filter((c) => !seen.has(c.id))];

  const { show } = snack;
  const failed = useCallback(() => show(t('actionFailed')), [show, t]);

  function startReply(c: Comment) {
    // 답글을 달면 그 묶음을 펼친다(Dart `_startReply`).
    setExpanded((s) => new Set(s).add(c.parentId ?? c.id));
    setEditing(null);
    setReplyTo(c);
  }

  function toggle(rootId: number) {
    setExpanded((s) => {
      const n = new Set(s);
      if (!n.delete(rootId)) n.add(rootId);
      return n;
    });
  }

  async function onLike(c: Comment) {
    if (!loggedIn) {
      requestNavigate('login');
      return;
    }
    const r = await commentLikeAction(c.id);
    if (r.kind === 'unauthorized') {
      requestNavigate('login');
      return;
    }
    if (r.kind === 'failed') {
      failed();
      return;
    }
    // 서버가 돌려준 최종 상태로 교체한다(낙관적 업데이트 없음).
    setLikes((m) => new Map(m).set(c.id, r.value));
  }

  async function onMoreComments() {
    if (cursor === null || loadingMore) return;
    setLoadingMore(true);
    const r = await moreCommentsAction(postId, cursor);
    setLoadingMore(false);
    if (r.kind !== 'ok') {
      failed();
      return;
    }
    setExtra((e) => [...e, ...r.value.comments]);
    setCursor(r.value.nextCursor);
  }

  async function onMenu(c: Comment, action: MoreAction) {
    setMenu(null);
    if (action === 'edit') {
      setReplyTo(null);
      setEditing(c);
      return;
    }
    if (action === 'delete') {
      const r = await deleteCommentAction(postId, c.id);
      if (r.kind === 'unauthorized') requestNavigate('login');
      else if (r.kind === 'failed') failed();
      else router.refresh();
      return;
    }
    if (!loggedIn) {
      requestNavigate('login');
      return;
    }
    if (action === 'report') {
      setReport(c);
      return;
    }
    // 차단 — 차단한 사람의 댓글은 서버가 BLOCKED 로 내려 준다.
    const memberId = c.author?.memberId;
    if (memberId === undefined) return;
    const r = await blockAction(postId, memberId);
    if (r.kind === 'ok') {
      show(t('blockDone'));
      router.refresh();
    } else if (r.kind === 'unauthorized') requestNavigate('login');
    else failed();
  }

  return (
    <>
      <section className="comments-section">
        <h2 className="comments-head">{t('post.commentCount', { count: commentCount })}</h2>
        <CommentList
          comments={all}
          expanded={expanded}
          likes={likes}
          onToggle={toggle}
          onLike={(c) => void onLike(c)}
          onReply={startReply}
          onMore={setMenu}
        />
        {cursor === null ? null : (
          <button type="button" className="comments-more" onClick={() => void onMoreComments()}>
            {t('comment.moreComments')}
          </button>
        )}
      </section>

      <CommentInput
        postId={postId}
        replyTo={replyTo}
        editing={editing}
        onCancelReply={() => setReplyTo(null)}
        onCancelEdit={() => setEditing(null)}
        onDone={() => {
          setReplyTo(null);
          setEditing(null);
        }}
        onFailed={failed}
      />

      <MoreSheet
        open={menu !== null}
        mine={menu?.mine ?? false}
        onClose={() => setMenu(null)}
        onPick={(a) => menu !== null && void onMenu(menu, a)}
      />
      <ReportSheet
        open={report !== null}
        onClose={() => setReport(null)}
        onSubmit={async (reason, detail) => {
          const target = report;
          setReport(null);
          if (target === null) return;
          const r = await reportAction({ targetType: 'COMMENT', targetId: target.id, reason, detail });
          if (r.kind === 'ok') show(t('report.done'));
          else if (r.kind === 'unauthorized') requestNavigate('login');
          else failed();
        }}
      />
      {snack.node}
    </>
  );
}
