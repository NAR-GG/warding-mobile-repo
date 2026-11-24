/**
 * 선수 평점 탭 로딩 스켈레톤 — 네이티브 `MatchDetailPlayerRatingSkeleton`.
 * 박스 색의 알파가 0.3 ↔ 0.6 으로 1100ms 씩 오간다(`AnimationController.repeat(reverse: true)`).
 * 모양: 요약 줄(100×16 두 개) · 구분선 · 팀 구역 둘(제목 90×19 + 선수 행 5개).
 */
export function RatingSkeleton() {
  const team = (key: string) => (
    <div key={key} className="mdsk-team">
      <div className="mdsk-pad">
        <span className="mdsk-box" style={{ width: 'calc(90 * var(--scale))', height: 'calc(19 * var(--scale))' }} />
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className={`mdsk-row${i % 2 === 0 ? ' mdsk-row--odd' : ''}`}>
          <span className="mdsk-box mdsk-box--r8" style={{ width: 'calc(38 * var(--scale))', height: 'calc(38 * var(--scale))' }} />
          <div className="mdsk-col">
            <span className="mdsk-box" style={{ width: 'calc(60 * var(--scale))', height: 'calc(14 * var(--scale))' }} />
            <span className="mdsk-box" style={{ width: 'calc(32 * var(--scale))', height: 'calc(12 * var(--scale))' }} />
          </div>
          <div className="mdsk-col mdsk-col--end">
            <span className="mdsk-box" style={{ width: 'calc(76 * var(--scale))', height: 'calc(14 * var(--scale))' }} />
            <span className="mdsk-box" style={{ width: 'calc(56 * var(--scale))', height: 'calc(14 * var(--scale))' }} />
          </div>
        </div>
      ))}
    </div>
  );
  return (
    <div className="mdsk" aria-hidden="true">
      <div className="mdsk-sum">
        <span className="mdsk-box" style={{ width: 'calc(100 * var(--scale))', height: 'calc(16 * var(--scale))' }} />
        <span className="mdsk-box" style={{ width: 'calc(100 * var(--scale))', height: 'calc(16 * var(--scale))' }} />
      </div>
      <hr className="mdsk-rule" />
      {team('a')}
      {team('b')}
    </div>
  );
}
