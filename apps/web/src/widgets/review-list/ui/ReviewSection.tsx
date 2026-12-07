import type { ReactNode } from 'react';

/**
 * 평점·코멘트 목록의 틀 — Flutter `player_comment_section.dart` 의 웹 구현에서 헤더·빈 상태만 뗀 것.
 *
 * 수치는 Dart 와 맞춘다 — 헤더 상하 16, 제목 14/w600, 개수 14/w400, 양옆 19.5.
 * 카드 배경 없이 `ReviewTile` 의 하단 구분선으로만 나눈다.
 *
 * `flush` 는 이미 자기 좌우 거터가 있는 안(선수 페이지 `.pl-body`)에 넣을 때 쓴다 — 켜면 양옆 여백을 걷어
 * 이중 거터를 막는다.
 */
export function ReviewSection({
  title,
  countLabel,
  empty,
  flush = false,
  hideHeader = false,
  children,
}: {
  title: string;
  countLabel: string;
  /** 항목이 없을 때 보일 문구. `null` 이면 항목이 있다는 뜻이다. */
  empty: string | null;
  flush?: boolean;
  /** 헤더(제목·개수)를 그리지 않는다 — 다른 제목 밑에 목록만 넣을 때. */
  hideHeader?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={flush ? 'comment-section comment-section--flush' : 'comment-section'}>
      {hideHeader ? null : (
        <header className="comment-section__head">
          <h2 className="comment-section__title">{title}</h2>
          <span className="comment-section__count">{countLabel}</span>
        </header>
      )}
      {empty !== null ? <p className="activity-empty">{empty}</p> : <ul>{children}</ul>}
    </section>
  );
}
