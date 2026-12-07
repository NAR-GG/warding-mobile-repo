import { getTranslations } from 'next-intl/server';
import { parseBlocks } from 'warding-api';
// 서버 호출은 `/server` 서브경로다 — 클라이언트 번들로 새지 않게 갈라 뒀다.
import { fetchComments, fetchPostDetail } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { RouterPullRefresh } from '@/shared/ui';
import { cloudinaryScaled, timeAgo } from '@/shared/lib';
import { readUtcOffset } from '@/shared/lib/index.server';

import { CommentSection } from './CommentSection';
import { PollCard } from './PollCard';
import { PostActions } from './PostActions';
import { PostBody } from './PostBody';
import { PostHeader } from './PostHeader';

/**
 * 커뮤니티 글 상세 — 첫 웹뷰 전환 화면.
 *
 * **SSR 로 본문까지 그린다.** 비회원 조회가 열려 있어(실측 2026-11-17) 토큰
 * 없이도 서버가 글을 받을 수 있다. 웹뷰가 빈 HTML 을 받고 JS 를 기다리는
 * CSR 대비 첫 페인트가 빠른 것이 전환의 목적이다.
 *
 * **토큰은 쿠키로 온다.** 네이티브가 웹뷰 쿠키스토어에 심어 주므로 첫 요청부터
 * 서버가 토큰을 들고 API 를 부른다 — 좋아요·스크랩 상태까지 SSR 로 그려져
 * 깜빡임이 없다. 브라우저로 직접 열면 토큰이 없어 비로그인 화면이 된다.
 */
export async function CommunityPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations('community');
  const tRoot = await getTranslations();
  const utcOffset = await readUtcOffset();
  const postId = Number(id);

  if (!Number.isFinite(postId)) {
    return <main className="post-error">{t('post.invalidUrl')}</main>;
  }

  const token = await readAuthToken();

  // 글은 자주 바뀌지 않지만 조회수·댓글수가 있어 길게 캐시하지 않는다.
  // 로그인 상태에서는 캐시하지 않는다 — `viewer` 가 사용자마다 달라서
  // 공유 캐시에 담으면 남의 좋아요 상태가 보인다.
  const options =
    token === null ? { revalidate: 30 } : { token, cache: 'no-store' as const };

  // **병렬로 부른다.** 댓글은 글에 의존하지 않으므로 줄세우면 왕복이 두 번
  // 쌓여 첫 페인트가 그만큼 늦어진다.
  const [result, commentResult] = await Promise.all([
    fetchPostDetail(postId, options),
    fetchComments(postId, {}, options),
  ]);

  if (!result.ok) {
    const { kind, statusCode } = result.failure;
    // 404 는 "없는 글" 이라 사용자가 할 수 있는 일이 다르다 — 재시도해도
    // 소용없으니 다시 시도하라고 안내하지 않는다(실측: 없는 id 는 404).
    const message =
      kind === 'noData' || statusCode === 404
        ? t('post.notFound')
        : kind === 'network'
          ? t('post.networkError')
          : t('post.loadFailed');
    return <main className="post-error">{message}</main>;
  }

  const post = result.value;
  // **분기 기준은 `bodyFormat` 이다**(Dart `isBlocks` 와 같다). 블록 수로
  // 가르면 투표만 있고 본문이 없는 글(`body: '[]'`)이 평문 분기로 떨어져
  // `[]` 가 날것으로 보인다 — 실측으로 겪었다(글 47번).
  const isBlocks = post.bodyFormat === 'BLOCKS';
  const blocks = isBlocks ? parseBlocks(post.body) : [];

  return (
    <RouterPullRefresh>
      <PostHeader
        postId={post.id}
        boardTeamId={post.boardTeamId}
        boardTeamCode={post.boardTeamCode}
        mine={post.viewer.mine}
        authorMemberId={post.author?.memberId ?? null}
        notificationEnabled={post.viewer.notificationEnabled}
        loggedIn={token !== null}
      />

      <article className="post">
        {/* 작성자 → 제목 → 본문 순(네이티브 `_body`): 아바타 34 · 닉네임 13/w600 + 팀 로고 14 ·
            아래 시각 11 w400. 조회수·좋아요 수는 보여주지 않는다(좋아요·댓글은 아래 행). */}
        <div className="post__meta">
          <img
            className="post__avatar"
            src={
              post.author?.profileImageUrl
                ? cloudinaryScaled(post.author.profileImageUrl, 68)
                : '/images/person.png'
            }
            alt=""
          />
          <div className="post__who">
            <span className="post__author">
              <span className="post__nickname">{post.author?.nickname ?? t('deletedAuthorParen')}</span>
              {post.author?.teamImageUrl ? (
                <img
                  className="post__team"
                  src={cloudinaryScaled(post.author.teamImageUrl, 28)}
                  alt=""
                />
              ) : null}
            </span>
            <span className="post__ago">
              {timeAgo(post.createdAt, undefined, tRoot, utcOffset)}
              {post.edited ? ` · ${t('post.edited')}` : ''}
            </span>
          </div>
        </div>

        <h1 className="post__title">{post.title}</h1>

        {isBlocks ? (
          <PostBody blocks={blocks} />
        ) : (
          <p className="post__text">{post.body}</p>
        )}

        {post.poll === null ? null : <PollCard postId={post.id} poll={post.poll} />}
      </article>

      <PostActions
        postId={post.id}
        liked={post.viewer.liked}
        likeCount={post.likeCount}
        scrapped={post.viewer.scrapped}
        commentCount={post.commentCount}
      />

      {/* 댓글만 실패하면 글은 그대로 보여준다 — 본문을 못 읽을 이유가 없다. */}
      {commentResult.ok ? (
        <CommentSection
          postId={post.id}
          comments={commentResult.value.comments}
          nextCursor={commentResult.value.nextCursor}
          commentCount={post.commentCount}
          loggedIn={token !== null}
        />
      ) : (
        <section className="comments-section">
          <p className="comments__empty">{t('post.commentsLoadFailed')}</p>
        </section>
      )}
    </RouterPullRefresh>
  );
}
