import type { PostSummary, RecentRating } from 'warding-api';

import { cloudinaryScaled } from '@/shared/lib';
import { WebLink } from '@/shared/ui';

import { minutesAgoLabel, postAgoLabel } from '../lib/rules';

import { ListBox, SectionHeader, TeamBadge } from './parts';

/**
 * 커뮤니티 글 — Flutter `home_community_section.dart`. 최신순 4건, 누르면 웹 글 상세.
 *
 * 네이티브는 상세에서 삭제·수정하고 돌아오면 홈 목록에 반영했다(`PostDetailResult`). 웹은
 * 상세가 같은 웹뷰의 다음 화면이라 **홈이 서버 렌더로 다시 그려질 때** 반영된다.
 * "커뮤니티 전체" 는 네이티브가 탭을 바꾸는데 웹은 목록 화면으로 이동한다(탭 표시줄은 홈
 * 진입을 웹으로 바꿀 때 `webview_tab_screen` 이 맡는다).
 */
export function CommunitySection({ posts, now }: { posts: PostSummary[]; now: Date }) {
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title="커뮤니티" subtitle="최신순" trailing="커뮤니티 전체" href="/community" />
      </div>
      <ListBox>
        {posts.map((p) => (
          <li key={p.id}>
            <WebLink className="hm-row" href={`/community/post/${p.id}`}>
              <TeamBadge code={p.author?.teamCode ?? 'LoL'} imageUrl={p.author?.teamImageUrl} size={28} />
              <span className="hm-row__main">
                <span className="hm-row__title">{p.title}</span>
                <span className="hm-row__meta">
                  <span>{postAgoLabel(p.createdAt, now)}</span>
                  {p.likeCount > 0 ? <span className="hm-row__like">👍 {p.likeCount}</span> : null}
                  {p.commentCount > 0 ? <span className="hm-row__cmt">💬 {p.commentCount}</span> : null}
                </span>
              </span>
              {p.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hm-row__thumb" src={cloudinaryScaled(p.thumbnailUrl, 88)} alt="" loading="lazy" />
              ) : null}
            </WebLink>
          </li>
        ))}
      </ListBox>
    </section>
  );
}

/**
 * 평점 한줄평 — Flutter `home_review_section.dart`. 없으면 섹션이 통째로 없다. 누르면 그
 * 선수의 평점 상세(웹 `/rating/:gameId/:participantId`)로 간다. 세 키가 모두 있어야 이동한다.
 *
 * 네이티브는 `highlightRatingId` 로 그 한줄평을 강조해 열었는데, 웹 평점 상세는 아직 그 쿼리를
 * 받지 않는다(TODO) — 같은 선수의 평점 화면까지만 간다.
 */
export function ReviewSection({ reviews, now }: { reviews: RecentRating[]; now: Date }) {
  if (reviews.length === 0) return null;
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title="평점 한줄평" subtitle="최신순" />
      </div>
      <ListBox>
        {reviews.map((r, i) => {
          const minutes = r.createdAt === null ? 0 : Math.max(0, (now.getTime() - r.createdAt.getTime()) / 60_000);
          const stars = Math.min(5, Math.max(0, r.stars));
          const body = (
            <>
              <TeamBadge code={r.teamCode} size={28} />
              <span className="hm-row__main">
                <span className="hm-review__comment">{r.comment}</span>
                <span className="hm-row__meta">
                  <span className="hm-review__stars">
                    {'★'.repeat(stars)}
                    <span className="hm-review__stars--off">{'☆'.repeat(5 - stars)}</span>
                  </span>
                  <span className="hm-review__by">
                    {r.playerName} {r.champion} · {r.nickname} · {minutesAgoLabel(minutes)}
                  </span>
                </span>
              </span>
            </>
          );
          const key = r.ratingId ?? i;
          return (
            <li key={key}>
              {r.gameId !== null && r.participantId !== null && r.playerId !== null ? (
                <WebLink className="hm-row hm-row--top" href={`/rating/${encodeURIComponent(r.gameId)}/${r.participantId}`}>
                  {body}
                </WebLink>
              ) : (
                <div className="hm-row hm-row--top">{body}</div>
              )}
            </li>
          );
        })}
      </ListBox>
    </section>
  );
}
