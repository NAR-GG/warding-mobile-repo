import { SkeletonBox } from '@/shared/ui';

import { MyActivityHeader } from './MyActivityHeader';

/** 글 한 줄 — 실제 `PostCard` 와 같은 클래스(`post-item*`)에 텍스트·썸네일 자리만 박스로 채운다. */
/** 글자 한 줄 자리 — 줄 높이(lh)만큼 자리를 잡고 박스는 그 안에서 가운데에 둔다. */
function Line({ w, h, lh }: { w: number; h: number; lh: number }) {
  return (
    <div style={{ height: `calc(${lh} * var(--scale))`, display: 'flex', alignItems: 'center' }}>
      <SkeletonBox w={w} h={h} />
    </div>
  );
}

function RowSkeleton({ wide }: { wide: boolean }) {
  return (
    <li className="post-item">
      <div className="post-item__link">
        <div className="post-item__main">
          <Line w={wide ? 220 : 170} h={18} lh={22.4} />
          <div style={{ marginTop: 'calc(4 * var(--scale))' }}>
            <Line w={wide ? 260 : 220} h={16} lh={21} />
          </div>
          <div className="post-item__meta" style={{ height: 'calc(18.1 * var(--scale))' }}>
            <SkeletonBox w={52} h={13} />
            <SkeletonBox w={72} h={13} />
          </div>
        </div>
        <span style={{ marginLeft: 'calc(12 * var(--scale))', display: 'flex' }}>
          <SkeletonBox w={62} h={62} r={6} />
        </span>
      </div>
    </li>
  );
}

/**
 * 목록을 받는 동안 보이는 화면.
 *
 * **헤더와 탭을 포함한다.** 탭까지 비면 화면이 통째로 바뀐 것처럼 보이고,
 * 탭 전환이 곧 페이지 이동이라 전환 중에도 눌릴 수 있어야 한다.
 *
 * **어느 탭인지는 헤더가 스스로 읽는다.** Next 의 `loading.tsx` 는 props 를
 * 받지 못해서(라우트 params 가 오지 않는다) 여기서 넘겨줄 수가 없다.
 *
 * 줄은 실제 `PostCard`(제목·미리보기·메타 + 62 썸네일)와 같은 치수다. 댓글·스크랩 탭도
 * 같은 골격이라 탭에 상관없이 자연스럽다.
 */
export function MyActivitySkeleton() {
  return (
    <main>
      <MyActivityHeader />

      <ul className="post-list" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <RowSkeleton key={i} wide={i % 2 === 0} />
        ))}
      </ul>
    </main>
  );
}
