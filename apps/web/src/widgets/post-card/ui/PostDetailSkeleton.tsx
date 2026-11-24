/**
 * 글 상세 스켈레톤 — Flutter `post_detail_skeleton.dart` 의 웹 구현.
 *
 * 본문 카드(아바타 34·작성자줄·제목 25·본문 3줄)와 "댓글 N" 자리, 댓글 3줄(아바타 28)이다.
 * 치수는 Dart 와 같고 펄스는 `.skeleton`(1100ms, 알파 0.3 ↔ 0.6, 선형)이다.
 */
function Bar({ w, h, mt = 0 }: { w?: number; h: number; mt?: number }) {
  return (
    <div
      className="skeleton sk-post__b"
      style={{
        width: w === undefined ? undefined : `calc(${w} * var(--scale))`,
        height: `calc(${h} * var(--scale))`,
        marginTop: mt === 0 ? undefined : `calc(${mt} * var(--scale))`,
      }}
    />
  );
}

function CommentRow() {
  return (
    <div className="sk-comment">
      <div className="skeleton sk-comment__avatar" />
      <div className="sk-comment__body">
        <Bar w={70} h={15} />
        <Bar h={19} mt={5} />
        <Bar w={50} h={14} mt={8} />
      </div>
    </div>
  );
}

export function PostDetailSkeleton() {
  return (
    <article className="sk-detail">
      <div className="sk-detail__head">
        <div className="sk-detail__who">
          <div className="skeleton sk-detail__avatar" />
          <div className="sk-detail__names">
            <Bar w={90} h={16} />
            <Bar w={60} h={14} mt={4} />
          </div>
        </div>
        <Bar h={25} mt={14} />
        <Bar h={23} mt={8} />
        <Bar h={23} mt={6} />
        <Bar w={180} h={23} mt={6} />
      </div>
      <div className="sk-detail__count">
        <Bar w={70} h={19} />
      </div>
      <CommentRow />
      <CommentRow />
      <CommentRow />
    </article>
  );
}
