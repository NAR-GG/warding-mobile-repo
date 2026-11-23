import { useTranslations } from 'next-intl';

/** 선수 페이지 로딩 틀 — 카드 모양만 잡는다(Dart `PlayerSkeleton`). */
export function PlayerSkeleton() {
  const t = useTranslations('player');
  return (
    <div className="pl-body" aria-busy="true" aria-label={t('loading')}>
      <div className="pl-card pl-skel pl-skel--hero" />
      <div className="pl-skel pl-skel--stats" />
      <div className="pl-skel pl-skel--tabs" />
      <div className="pl-card pl-skel pl-skel--block" />
      <div className="pl-card pl-skel pl-skel--block" />
    </div>
  );
}
