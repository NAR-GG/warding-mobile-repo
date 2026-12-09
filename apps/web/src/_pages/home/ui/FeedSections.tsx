import { getTranslations } from 'next-intl/server';
import type { PostSummary, RecentRating } from 'warding-api';

import { cloudinaryScaled } from '@/shared/lib';
import { WebLink } from '@/shared/web-link';

import { postAgo, type Ago } from '../lib/rules';

import { ListBox, SectionHeader, TeamBadge } from './parts';

/**
 * 커뮤니티 글 — Flutter `home_community_section.dart`. 최신순 4건, 누르면 웹 글 상세.
 *
 * 네이티브는 상세에서 삭제·수정하고 돌아오면 홈 목록에 반영했다(`PostDetailResult`). 웹은
 * 상세가 같은 웹뷰의 다음 화면이라 **홈이 서버 렌더로 다시 그려질 때** 반영된다.
 * "커뮤니티 전체" 는 네이티브처럼 커뮤니티 **탭**으로 간다(`tab`).
 */
export async function CommunitySection({ posts, now }: { posts: PostSummary[]; now: Date }) {
  const t = await getTranslations('home');
  const ago = (a: Ago | null): string => (a === null ? '' : t(`ago.${a.unit}`, { n: a.n }));
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader
          title={t('communityTitle')}
          subtitle={t('sortLatest')}
          trailing={t('seeAllCommunity')}
          tab="community"
        />
      </div>
      <ListBox>
        {posts.map((p) => (
          <li key={p.id}>
            <WebLink className="hm-row" href={`/community/post/${p.id}`}>
              {/* 사전이 먼저, 사전에 없는 팀만 응답의 작성 시점 로고(Dart `fallbackImageUrl`) */}
              <TeamBadge code={p.author?.teamCode ?? 'LoL'} fallbackImageUrl={p.author?.teamImageUrl} size={28} />
              <span className="hm-row__main">
                <span className="hm-row__title">{p.title}</span>
                <span className="hm-row__meta">
                  <span>{ago(postAgo(p.createdAt, now))}</span>
                  {p.likeCount > 0 ? (
                    <span className="hm-row__like">
                      <i className="hm-ico hm-ico--thumb" aria-hidden="true" />
                      {p.likeCount}
                    </span>
                  ) : null}
                  {p.commentCount > 0 ? (
                    <span className="hm-row__cmt">
                      <i className="hm-ico hm-ico--msg" aria-hidden="true" />
                      {p.commentCount}
                    </span>
                  ) : null}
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
 * 네이티브의 `highlightRatingId` 처럼 `?highlight=<ratingId>` 를 실어 보내면 평점 상세가 그
 * 한줄평을 불러온 뒤 그 자리로 스크롤한다(`ReviewList`).
 */
export async function ReviewSection({ reviews, now }: { reviews: RecentRating[]; now: Date }) {
  if (reviews.length === 0) return null;
  const t = await getTranslations('home');
  // Dart `_ReviewTile` 은 60분 이상이면 일수 없이 **시간으로만** 센다(30시간 전).
  const reviewAgo = (m: number): string => {
    const n = Math.max(0, Math.floor(m));
    return n < 60 ? t('ago.minutes', { n }) : t('ago.hours', { n: Math.floor(n / 60) });
  };
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title={t('reviewTitle')} subtitle={t('sortLatest')} />
      </div>
      <ListBox>
        {reviews.map((r, i) => {
          const minutes = r.createdAt === null ? 0 : Math.max(0, (now.getTime() - r.createdAt.getTime()) / 60_000);
          const stars = Math.min(5, Math.max(0, r.stars));
          const body = (
            <>
              <TeamBadge code={r.teamCode} size={28} emptyImageUrl="/images/person.png" />
              <span className="hm-row__main">
                <span className="hm-review__comment">{r.comment}</span>
                <span className="hm-row__meta hm-row__meta--rv">
                  <span className="hm-review__stars">
                    {'★'.repeat(stars)}
                    <span className="hm-review__stars--off">{'☆'.repeat(5 - stars)}</span>
                  </span>
                  <span className="hm-review__by">
                    {r.playerName} {r.champion} · {r.nickname} · {reviewAgo(minutes)}
                  </span>
                </span>
              </span>
            </>
          );
          const key = r.ratingId ?? i;
          return (
            <li key={key}>
              {r.gameId !== null && r.participantId !== null && r.playerId !== null ? (
                <WebLink className="hm-row hm-row--top" href={`/rating/${encodeURIComponent(r.gameId)}/${r.participantId}${r.ratingId !== null ? `?highlight=${encodeURIComponent(String(r.ratingId))}` : ''}`}>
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
