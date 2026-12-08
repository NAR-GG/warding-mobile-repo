/** 탭 내용이 아직 스트리밍으로 오는 동안 자리 — 섹션 제목 + 카드 몇 개. 훅이 없어 서버·클라이언트 어디서나 쓴다. */
export function TabPending({ label }: { label: string }) {
  const box = (w: string, h: number, r = 8) => ({
    width: w,
    height: `calc(${h} * var(--scale))`,
    borderRadius: `calc(${r} * var(--scale))`,
  });
  return (
    <div className="pl-sk pl-slide__pending" aria-busy="true" aria-label={label}>
      <span className="pl-sk__box" style={box('34%', 17, 4)} />
      {[0, 1, 2].map((i) => (
        <span key={i} className="pl-sk__box" style={box('100%', 88, 12)} />
      ))}
    </div>
  );
}
