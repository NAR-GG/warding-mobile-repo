import { useTranslations } from 'next-intl';

/** 내 선수·월즈 솔랭 로딩 틀 — 줄 모양만 잡는다. */
export function MyPlayersSkeleton() {
  const t = useTranslations('myPlayers');
  return (
    <div className="mp-skel" aria-busy="true" aria-label={t('loading')}>
      <div className="mp-skel__search" />
      <div className="mp-skel__list">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="mp-skel__row" />
        ))}
      </div>
    </div>
  );
}
