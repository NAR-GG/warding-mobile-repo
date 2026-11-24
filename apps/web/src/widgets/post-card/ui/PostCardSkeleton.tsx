/**
 * 목록 카드 스켈레톤 — Flutter `post_list_item_skeleton.dart` 의 웹 구현.
 *
 * **SSR 이라 서버가 글을 받을 때까지 화면에 아무것도 없다.** 네이티브는 탭을
 * 누르는 즉시 스켈레톤을 그리는데, 웹뷰는 그 사이 멈춘 것처럼 보인다.
 *
 * 모양은 Dart 와 같다 — 패딩 20/18, 아래 구분선, 제목 2줄(전체·160)·미리보기 2줄(전체·220)·
 * 메타(40·70). 1100ms 동안 색 알파가 0.3 ↔ 0.6 으로 선형 왕복한다(`.skeleton`).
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

export function PostCardSkeleton() {
  return (
    <li className="sk-post">
      <Bar h={22} />
      <Bar w={160} h={22} mt={6} />
      <Bar h={21} mt={10} />
      <Bar w={220} h={21} mt={4} />
      <div className="sk-post__meta">
        <Bar w={40} h={16} />
        <Bar w={70} h={16} />
      </div>
    </li>
  );
}

/** 목록 한 화면 분량. 6개는 Dart 와 같은 수다. */
export function PostListSkeleton() {
  return (
    <main>
      <ul className="post-list">
        {Array.from({ length: 6 }, (_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </ul>
    </main>
  );
}
