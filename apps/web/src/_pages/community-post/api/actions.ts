'use server';

import { revalidatePath } from 'next/cache';
import type { Comment, Poll } from 'warding-api';
import {
  blockMember,
  createComment,
  deleteComment,
  deletePost,
  fetchComments,
  reportTarget,
  toggleCommentLike,
  togglePostLike,
  togglePostNotification,
  togglePostScrap,
  updateComment,
  votePoll,
  type LikeResult,
  type ReportReason,
  type ReportTargetType,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

/**
 * 상세 화면의 쓰기 액션.
 *
 * **토큰은 서버가 쿠키에서 읽는다.** 클라이언트가 토큰을 들고 다니지 않으므로
 * 액션 인자에 넣지 않는다 — 넣으면 번들과 네트워크에 토큰이 노출된다.
 *
 * **낙관적 업데이트를 하지 않는다.** 서버가 토글 후 최종 상태를 돌려주므로
 * 호출부가 그 값으로 교체한다 — 연타해도 서버 값으로 수렴한다(Dart 의
 * 명시적 결정과 같다).
 *
 * 비로그인이면 아예 부르지 않고 `'unauthorized'` 를 돌려준다. 호출부가 그걸
 * 로그인 유도로 바꾼다 — 서버에 401 을 받으러 가는 왕복을 아낀다.
 */
export type ActionResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

export async function likeAction(postId: number): Promise<ActionResult<LikeResult>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await togglePostLike(postId, { token });
  if (!r.ok) {
    return r.failure.kind === 'unauthorized'
      ? { kind: 'unauthorized' }
      : { kind: 'failed' };
  }
  return { kind: 'ok', value: r.value };
}

export async function scrapAction(postId: number): Promise<ActionResult<boolean>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await togglePostScrap(postId, { token });
  if (!r.ok) {
    return r.failure.kind === 'unauthorized'
      ? { kind: 'unauthorized' }
      : { kind: 'failed' };
  }
  return { kind: 'ok', value: r.value };
}

/**
 * 댓글 작성.
 *
 * **성공하면 페이지를 다시 그린다**(`revalidatePath`). 새 댓글을 클라이언트가
 * 직접 끼워 넣지 않는 이유는, 서버가 멘션 대상과 답글 위치(`parentId`)를
 * 정하기 때문이다 — 앱이 추측해 그리면 새로고침했을 때 자리가 달라진다.
 *
 * 답글이면 `replyToCommentId` 를 넘긴다. 그 값으로 서버가 최상위 댓글을
 * 찾아 붙이고 `@닉네임` 도 채운다.
 */
export async function commentAction(
  postId: number,
  body: string,
  replyToCommentId?: number,
): Promise<ActionResult<number>> {
  const text = body.trim();
  // 빈 댓글은 보내지 않는다. 서버 왕복을 아끼고, 버튼도 비활성이라 정상
  // 경로로는 오지 않는다.
  if (text === '') return { kind: 'failed' };

  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await createComment(
    postId,
    replyToCommentId === undefined
      ? { body: text }
      : { body: text, replyToCommentId },
    { token },
  );

  if (!r.ok) {
    return r.failure.kind === 'unauthorized'
      ? { kind: 'unauthorized' }
      : { kind: 'failed' };
  }

  revalidatePath(`/community/post/${postId}`);
  return { kind: 'ok', value: r.value };
}

/**
 * 투표.
 *
 * 서버가 투표 후 **상태를 통째로** 돌려주므로 그 값으로 카드를 교체한다 —
 * 분포가 막 공개되는 경우(`resultsVisible` 이 투표 뒤에 켜진다)까지 한 번에
 * 반영된다. 낙관적 업데이트를 하면 그 전환을 손으로 흉내내야 한다.
 *
 * **단일 선택은 변경이 안 된다**(서버 계약). 호출부가 이미 고른 상태에서는
 * 버튼을 잠근다.
 */
export async function voteAction(
  postId: number,
  optionId: number,
): Promise<ActionResult<Poll>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await votePoll(postId, optionId, { token });
  if (!r.ok) {
    return r.failure.kind === 'unauthorized'
      ? { kind: 'unauthorized' }
      : { kind: 'failed' };
  }
  return { kind: 'ok', value: r.value };
}

/** 서버 결과를 화면이 쓰는 세 갈래로 접는다. */
function fold<T>(r: { ok: true; value: T } | { ok: false; failure: { kind: string } }): ActionResult<T> {
  if (r.ok) return { kind: 'ok', value: r.value };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}

/** 이 글 알림 켬/끔 — 토글 후 수신 여부를 돌려준다(Dart `toggleNotification`). */
export async function notificationAction(postId: number): Promise<ActionResult<boolean>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return fold(await togglePostNotification(postId, { token }));
}

/** 댓글 추천 토글 — 서버가 최종 상태와 개수를 준다. */
export async function commentLikeAction(commentId: number): Promise<ActionResult<LikeResult>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  return fold(await toggleCommentLike(commentId, { token }));
}

/** 내 댓글 수정. 성공하면 상세를 다시 그린다. */
export async function updateCommentAction(
  postId: number,
  commentId: number,
  body: string,
): Promise<ActionResult<true>> {
  const text = body.trim();
  if (text === '') return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await updateComment(commentId, text, { token });
  if (r.ok) revalidatePath(`/community/post/${postId}`);
  return r.ok ? { kind: 'ok', value: true } : fold(r);
}

/** 내 댓글 삭제(소프트). 성공하면 상세를 다시 그린다. */
export async function deleteCommentAction(
  postId: number,
  commentId: number,
): Promise<ActionResult<true>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await deleteComment(commentId, { token });
  if (r.ok) revalidatePath(`/community/post/${postId}`);
  return r.ok ? { kind: 'ok', value: true } : fold(r);
}

/** 내 글 삭제(소프트). 화면이 목록으로 되돌아간다. */
export async function deletePostAction(postId: number): Promise<ActionResult<true>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await deletePost(postId, { token });
  return r.ok ? { kind: 'ok', value: true } : fold(r);
}

/**
 * 신고. **같은 대상 재신고(409)는 접수된 것으로 본다**(Dart `report` 가 그렇게 한다).
 * 기타 사유는 상세(≤200자)가 필수다.
 */
export async function reportAction(input: {
  targetType: ReportTargetType;
  targetId: number;
  reason: ReportReason;
  detail: string | null;
}): Promise<ActionResult<true>> {
  const detail = input.detail === null ? null : input.detail.trim().slice(0, 200);
  if (input.reason === 'ETC' && (detail === null || detail === '')) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await reportTarget({ ...input, detail }, { token });
  if (r.ok) return { kind: 'ok', value: true };
  if (r.failure.statusCode === 409) return { kind: 'ok', value: true };
  return fold(r);
}

/** 사용자 차단. 차단한 사람의 댓글은 서버가 BLOCKED 로 내려 준다. */
export async function blockAction(postId: number, memberId: number): Promise<ActionResult<true>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };
  const r = await blockMember(memberId, { token });
  if (r.ok) revalidatePath(`/community/post/${postId}`);
  return r.ok ? { kind: 'ok', value: true } : fold(r);
}

/** 댓글 다음 페이지("댓글 더 보기"). 오래된 순이라 받은 순서를 그대로 이어 붙인다. */
export async function moreCommentsAction(
  postId: number,
  cursor: number,
): Promise<ActionResult<{ comments: Comment[]; nextCursor: number | null }>> {
  const token = await readAuthToken();
  const options = token === null ? { cache: 'no-store' as const } : { token, cache: 'no-store' as const };
  const r = await fetchComments(postId, { cursor }, options);
  if (!r.ok) return { kind: 'failed' };
  return { kind: 'ok', value: r.value };
}
