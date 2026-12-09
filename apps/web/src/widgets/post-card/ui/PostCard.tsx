import { getTranslations } from 'next-intl/server';
import type { PostSummary } from 'warding-api';

import { cloudinaryScaled, timeAgo } from '@/shared/lib';
import { readUtcOffset } from '@/shared/lib/index.server';

import { postCardClickPayload } from '@/shared/analytics';
import { WebLink } from '@/shared/web-link';

import { PostPreview } from './PostPreview';

/**
 * 글 한 줄 — Flutter `features/community/presentation/widgets/
 * post_list_item.dart` 의 웹 구현.
 *
 * **목록과 검색이 같은 카드를 쓴다.** 서버가 두 응답을 같은 모양으로 주므로
 * (실측 2026-11-19: 필드 14개 동일) Dart 쪽도 `PostListItem` 하나를 재사용한다.
 * FSD 에서 page 끼리는 서로 import 할 수 없어 아래 레이어인 `shared` 에 둔다.
 *
 * **`packages/ui` 가 아닌 이유**는 따로다. 거기는 `core/ui/` 의 짝인데 이
 * 카드의 Dart 원본은 기능 폴더 안(`features/community/.../widgets/`)이다 —
 * 한 기능 전용 위젯을 앱 공용 자리에 두지 않는 규칙과 같다.
 *
 * 수치는 Dart 와 맞춘다 — 제목 16/w700, 미리보기 14/w400 2줄, 메타 12.5,
 * 썸네일 62, 패딩 20/18.
 *
 * 링크는 `WebLink` 다 — 목록 → 상세가 둘 다 웹이라 네이티브 브리지를 거치지
 * 않지만, **이동 깊이를 기록해야** 상세의 뒤로가기가 네이티브가 아니라 웹
 * 히스토리를 되돌린다. 카드 본체는 서버 컴포넌트로 남고 링크만 클라이언트다.
 *
 * **이미지는 Cloudinary 변환을 끼운다.** 서버가 변환 없는 원본 URL 을 주기
 * 때문에 그대로 쓰면 62px 칸에 원본(141KB)을 받는다 — 변환하면 6.6KB 다
 * (실측 2026-11-20, 21배). Dart `cloudinaryScaled` 와 같은 규칙이다.
 */
export async function PostCard({ post, position }: { post: PostSummary; position?: number }) {
  const t = await getTranslations();
  const utcOffset = await readUtcOffset();
  const thumb = post.thumbnailUrl;

  return (
    <li className="post-item">
      <WebLink
        className="post-item__link"
        href={`/community/post/${post.id}`}
        trackOnClick={position === undefined ? undefined : postCardClickPayload(post.id, position)}
      >
        <div className="post-item__main">
          <h2 className="post-item__title">
            {/* 투표 글은 제목 앞에 배지 — 목록을 훑을 때 바로 걸린다.
                썸네일 칸은 사진·영상용으로 남긴다. */}
            {post.hasPoll ? <span className="post-item__poll">{t('community.pollBadge')}</span> : null}
            {post.title}
          </h2>

          <PostPreview text={post.bodyPreview} />

          <div className="post-item__meta">
            {/* 추천·댓글은 0 이면 그리지 않는다. 아무도 반응하지 않은 글에
                '0' 을 붙여두면 그 사실만 강조된다(Dart 와 같은 판단). */}
            {post.likeCount > 0 ? (
              <span className="post-item__stat post-item__stat--like">
                <ThumbUpIcon />
                {post.likeCount}
              </span>
            ) : null}
            {post.commentCount > 0 ? (
              <span className="post-item__stat post-item__stat--comment">
                <CommentIcon />
                {post.commentCount}
              </span>
            ) : null}

            <span className="post-item__time">{timeAgo(post.createdAt, undefined, t, utcOffset)}</span>

            <span className="post-item__author">
              {/* 닉네임을 따로 감싼다 — `text-overflow: ellipsis` 는 블록
                  컨테이너의 인라인 콘텐츠에만 걸려서, flex 부모의 텍스트
                  노드에 직접 주면 잘리기만 하고 말줄임표가 안 나온다. */}
              <span className="post-item__nickname">
                {post.author?.nickname ?? t('community.deletedAuthor')}
              </span>
              {post.author?.teamImageUrl ? (
                <img
                  className="post-item__team"
                  src={cloudinaryScaled(post.author.teamImageUrl, 26)}
                  alt=""
                  loading="lazy"
                />
              ) : null}
            </span>
          </div>
        </div>

        {thumb !== null && thumb !== '' ? (
          <img
            className="post-item__thumb"
            src={cloudinaryScaled(thumb, 124)}
            alt=""
            loading="lazy"
          />
        ) : null}
      </WebLink>
    </li>
  );
}

/* 아이콘은 인라인이다. Flutter 는 svg 에셋을 쓰지만(`assets/icons/*.svg`), 목록은
 * 한 화면에 수십 개가 깔려서 에셋 요청이 그만큼 늘어난다. */

function ThumbUpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

function CommentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
