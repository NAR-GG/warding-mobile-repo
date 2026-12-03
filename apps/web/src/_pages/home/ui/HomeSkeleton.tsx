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

/** 실제 `SectionHeader` 높이(약 21)에 맞춘 제목 줄 — 뒤 콘텐츠와의 간격 10 은 각 부품의 마진과 같다. */
function Title({ w = 88, gap = 10 }: { w?: number; gap?: number }) {
  return (
    <div
      className="hm-pad"
      style={{ display: 'flex', alignItems: 'center', height: 'calc(21 * var(--scale))', marginBottom: `calc(${gap} * var(--scale))` }}
    >
      {bar(w, 17)}
    </div>
  );
}

/** 솔랭 히어로 카드 — 얼굴 영역(198) + 응원 패널(74) 두 단. 아래로 "오늘 끝난 경기" 줄·칩·전체 보기 버튼. */
function Solo() {
  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <div className="hm-sk__card" style={{ borderRadius: 'calc(14 * var(--scale))' }}>
          <div style={{ height: 'calc(198 * var(--scale))', padding: 'calc(16 * var(--scale))', boxSizing: 'border-box' }}>
            {bar(22, 22, 11)}
            <div style={{ height: 'calc(10 * var(--scale))' }} />
            {bar(80, 28, 6)}
            <div style={{ height: 'calc(40 * var(--scale))' }} />
            {bar(170, 40, 6)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 'calc(74 * var(--scale))', padding: '0 calc(16 * var(--scale))', boxSizing: 'border-box' }}>
            <div>
              {bar(80, 12)}
              <div className="hm-sk__gap8" />
              {bar(60, 24, 6)}
            </div>
            {bar(118, 47, 14)}
          </div>
        </div>
      </div>
      <div style={{ margin: 'calc(16 * var(--scale)) calc(20 * var(--scale)) 0' }}>{bar(150, 15)}</div>
      <div style={{ margin: 'calc(10 * var(--scale)) calc(20 * var(--scale)) 0' }}>{bar(154, 44, 22)}</div>
      <div style={{ margin: 'calc(10 * var(--scale)) calc(20 * var(--scale)) 0' }}>{bar('full', 40, 10)}</div>
    </section>
  );
}

function Chips() {
  return (
    <div className="hm-chips" aria-hidden="true">
      {[84, 112, 124].map((w, i) => (
        <span key={i}>{bar(w, 30, 999)}</span>
      ))}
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
  return <div className="hm-sk__strip hm-sk__strip--matches" style={{ marginTop: 0 }}>{[0, 1, 2].map(card)}</div>;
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
      <div className="hm-fixed">
        <header className="hm-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hm-top__logo" src="/images/warding.svg" alt="Warding" />
          <span className="hm-top__bell" style={{ background: 'none' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="hm-top__bell-icon" src="/icons/bell.svg" alt="" />
          </span>
        </header>
      </div>
      <div className="hm-body">
        <Solo />
        <section className="hm-sec">
          <Title w={80} />
          <TodayMatches />
        </section>
        <section className="hm-sec">
          <Title w={100} gap={0} />
          <Chips />
          <div className="hm-sk__inset" style={{ marginTop: 'calc(10 * var(--scale))' }}>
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
      </div>
    </main>
  );
}
