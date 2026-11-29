import type { ReactNode } from 'react';
import { StarRating } from 'warding-ui';

import { cloudinaryScaled } from '@/shared/lib';
import { FadeImg } from '@/shared/ui';
import { Avatar } from '@/widgets/review-card';

/**
 * 평점·코멘트 한 건 — Flutter `player_comment_section.dart` 타일의 웹 구현.
 *
 * 작성자 줄(아바타 32 · 닉네임 · 팀 로고 · 시각) → 별점 → 글. 별점은 `rating` 이 있을 때만 그린다
 * (선수 페이지 응원 한마디는 별점이 없다). 팀 로고는 `teamImageUrl` 이 `null` 이면 회색 원, `undefined` 면
 * 아예 그리지 않는다(팀 정보 자체가 없는 목록용).
 * `actions` 는 글 아래 한 줄(공감·더보기 등)이다 — 호출부 몫이라 틀은 내용을 모른다.
 */
export function ReviewTile({
  id,
  nickname,
  profileImageUrl,
  teamImageUrl,
  time,
  rating,
  starLabel,
  text,
  highlighted = false,
  actions,
}: {
  id?: string;
  nickname: string;
  profileImageUrl: string | null;
  teamImageUrl?: string | null;
  time?: { iso: string; label: string } | null;
  rating?: number;
  starLabel?: string;
  text: string | null;
  highlighted?: boolean;
  actions?: ReactNode;
}) {
  return (
    <li id={id} className={`comment-tile${highlighted ? ' comment-tile--hl' : ''}`}>
      <div className="review-card__author">
        <Avatar url={profileImageUrl} size={32} />
        <span className="review-card__nickname">{nickname}</span>
        {teamImageUrl ? (
          <FadeImg
            className="review-card__badge"
            src={cloudinaryScaled(teamImageUrl, 42)}
            alt=""
            aria-hidden="true"
          />
        ) : teamImageUrl === null ? (
          <span className="review-card__badge review-card__badge--empty" />
        ) : null}
        {time ? (
          <time className="review-card__time" dateTime={time.iso}>
            {time.label}
          </time>
        ) : null}
      </div>

      {rating !== undefined ? <StarRating rating={rating} label={starLabel} /> : null}

      {text ? <p className="review-card__comment">{text}</p> : null}

      {actions ? <div className="comment-tile__actions">{actions}</div> : null}
    </li>
  );
}
