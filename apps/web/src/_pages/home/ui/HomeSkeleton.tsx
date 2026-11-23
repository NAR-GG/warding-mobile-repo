/**
 * 홈 로딩 — 섹션마다 **실제 크기·여백**을 맞춘 스켈레톤(Dart `home_skeletons.dart`).
 * 데이터로 바뀔 때 화면이 튀지 않게 순서도 같다: 솔랭 → 오늘 경기 → 순위표 → 커뮤니티 →
 * 평점 한줄평 → 뉴스. 상자 하나에 색만 칠하지 않고 줄·썸네일 모양까지 잡는다.
 */
const bar = (w: number | 'full', h: number, r = 4, extra = '') => (
  <span
    className={`hm-sk__box ${extra}`}
    style={{ width: w === 'full' ? '100%' : `calc(${w} * var(--scale))`, height: `calc(${h} * var(--scale))`, borderRadius: r }}
  />
);

function Title() {
  return (
    <div className="hm-sk__title">
      {bar(88, 17)}
    </div>
  );
}

function TodayMatches() {
  const card = (k: number) => (
    <div key={k} className="hm-sk__match">
      {bar(52, 16, 8)}
      <div className="hm-sk__gap12" />
      {[0, 1].map((i) => (
        <div key={i} className="hm-sk__teamrow">
          {bar(24, 24, 12)}
          <span style={{ width: 'calc(8 * var(--scale))' }} />
          {bar(46, 12)}
          <i />
          {bar(10, 12)}
        </div>
      ))}
    </div>
  );
  return <div className="hm-sk__strip hm-sk__strip--matches">{[0, 1, 2].map(card)}</div>;
}

function Standings() {
  return (
    <div className="hm-sk__card">
      <div className="hm-sk__grouphead">{bar(64, 12)}</div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="hm-sk__standrow">
          {bar(14, 12)}
          <span style={{ width: 'calc(12 * var(--scale))' }} />
          {bar(28, 28, 14)}
          <span style={{ width: 'calc(10 * var(--scale))' }} />
          {bar(60, 12)}
          <i />
          {bar(34, 12)}
          <span style={{ width: 'calc(18 * var(--scale))' }} />
          {bar(22, 12)}
        </div>
      ))}
    </div>
  );
}

function ListCard({ rows }: { rows: number }) {
  return (
    <div className="hm-sk__card">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="hm-sk__listrow">
          {bar('full', 14)}
          <div className="hm-sk__gap8" />
          {bar(120, 11)}
        </div>
      ))}
    </div>
  );
}

function NewsCard({ rows }: { rows: number }) {
  return (
    <div className="hm-sk__card">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="hm-sk__newsrow">
          {bar(62, 47, 6)}
          <div className="hm-sk__newsbody">
            {bar('full', 14)}
            <div style={{ height: 'calc(6 * var(--scale))' }} />
            {bar(150, 14)}
            <div className="hm-sk__gap8" />
            {bar(90, 11)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <main className="hm" aria-busy="true">
      <div className="hm-top" />
      <section className="hm-sec">
        <Title />
        <div className="hm-sk__hero" />
      </section>
      <section className="hm-sec">
        <Title />
        <TodayMatches />
      </section>
      <section className="hm-sec">
        <Title />
        <div className="hm-sk__inset">
          <Standings />
        </div>
      </section>
      <section className="hm-sec">
        <Title />
        <div className="hm-sk__inset">
          <ListCard rows={4} />
        </div>
      </section>
      <section className="hm-sec">
        <Title />
        <div className="hm-sk__inset">
          <ListCard rows={4} />
        </div>
      </section>
      <section className="hm-sec">
        <Title />
        <div className="hm-sk__inset">
          <NewsCard rows={4} />
        </div>
      </section>
    </main>
  );
}
