/** 홈 로딩 — 솔랭 카드·목록 상자 모양만 잡는다(레이아웃이 튀지 않게, Dart `home_skeletons`). */
export function HomeSkeleton() {
  return (
    <main className="hm" aria-busy="true">
      <div className="hm-top" />
      <div className="hm-skel hm-skel--hero" />
      <div className="hm-skel hm-skel--box" />
      <div className="hm-skel hm-skel--box" />
    </main>
  );
}
