import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';

import { PlayerHeader } from './PlayerHeader';

/** Dart `NarSkeletonBox(width·scale, height·scale, radius)` — 값은 375 기준이다. */
function Box({ w, h, r = 4 }: { w: number; h: number; r?: number }) {
  const style: CSSProperties = {
    width: `calc(${w} * var(--scale))`,
    height: `calc(${h} * var(--scale))`,
    borderRadius: `calc(${r} * var(--scale))`,
  };
  return <span className="pl-sk__box" style={style} />;
}

/**
 * 선수 페이지 첫 로딩 틀. 실제 화면과 같은 순서로 둔다 — 내 선수 줄 → 히어로 → 탭 5개 → 섹션
 * 제목 + 카드. 헤더는 제목·벨 없이 뒤로가기만 있다(Dart 도 `detail == null` 이면 제목 `''`, 벨 없음).
 */
export function PlayerSkeleton({ tabRoot = false, bare = false }: { tabRoot?: boolean; bare?: boolean }) {
  const t = useTranslations('player');
  return (
    <>
      {bare ? null : <PlayerHeader title="" hideBack={tabRoot} subscribed={false} />}
      <div className="pl-sk" aria-busy="true" aria-label={t('loading')}>
        <div className="pl-sk__stories" style={{ justifyContent: 'space-between' }}>
          {[0, 1].map((i) => (
            <span key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'calc(6 * var(--scale))' }}>
              <Box w={58} h={58} r={29} />
              <Box w={28} h={12} />
            </span>
          ))}
        </div>
        <div className="pl-sk__herobox">
          <Box w={90} h={13} />
          <Box w={140} h={34} r={6} />
          <Box w={180} h={13} />
        </div>
        <div className="pl-sk__tabs" style={{ paddingTop: 'calc(15 * var(--scale))', paddingBottom: 'calc(15 * var(--scale))' }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Box key={i} w={40} h={20} />
          ))}
        </div>
        <div className="pl-body">
        <div className="pl-sk__title">
          <Box w={120} h={17} />
        </div>
        <div style={{ display: 'flex', gap: 'calc(10 * var(--scale))', overflow: 'hidden' }}>
          {[0, 1, 2].map((i) => (
            <Box key={i} w={112} h={250} r={12} />
          ))}
        </div>
        </div>
      </div>
    </>
  );
}
