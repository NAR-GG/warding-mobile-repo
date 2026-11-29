import { useTranslations } from 'next-intl';
import type { PlayerSoloRank } from 'warding-api';
import { Card } from 'warding-ui';

import { TIER_VARIANT, summarizeTier, type TierSummary, type TierVariant } from '../../lib/tier';
import { formatCount } from '../../lib/format';

const DASH = '-';

function Emblem({ asset, size }: { asset: string | null; size: 'sm' | 'md' }) {
  if (asset === null) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`pl-rec__emb pl-rec__emb--${size}`} src={`/images/tiers/${asset}.webp`} alt="" />;
}

/** A안 — 3칸(티어 · LP · 최근 판 전적) + 티어 옆 작은 아이콘. */
function TierA({ s }: { s: TierSummary }) {
  const t = useTranslations('player');
  return (
    <div className="pl-rec__tiers">
      <Card className="pl-rec__cell">
        <small>{t('recTier')}</small>
        <b>
          <Emblem asset={s.asset} size="sm" />
          <span className="pl-rec__name">{s.name ?? DASH}</span>
        </b>
      </Card>
      <Card className="pl-rec__cell">
        <small>LP</small>
        <b>{s.lp === null ? DASH : formatCount(s.lp)}</b>
      </Card>
      <Card className="pl-rec__cell">
        <small>{t('recRecentGames', { count: s.games })}</small>
        <b>{s.games === 0 ? DASH : t('winLoss', { wins: s.wins, losses: s.losses })}</b>
      </Card>
    </div>
  );
}

/** B안 — 엠블럼 카드 + 최근 10판 점. */
function TierB({ s }: { s: TierSummary }) {
  const t = useTranslations('player');
  const wins = s.dots.filter(Boolean).length;
  return (
    <Card className="pl-rec__card">
      <Emblem asset={s.asset} size="md" />
      <div className="pl-rec__card-info">
        <b>{s.name ?? DASH}</b>
        <span>{s.lp === null ? DASH : `${formatCount(s.lp)} LP`}</span>
        <div className="pl-rec__dots">
          <small>{t('recRecent10')}</small>
          <span aria-hidden="true">
            {s.dots.map((win, i) => (
              <i key={i} className={win ? 'pl-rec__dot--win' : ''} />
            ))}
          </span>
          <small>{s.dots.length === 0 ? DASH : t('winLoss', { wins, losses: s.dots.length - wins })}</small>
        </div>
      </div>
    </Card>
  );
}

/**
 * 솔랭 티어 블록. 표시안은 `lib/tier` 의 `TIER_VARIANT`(기본 A) — 팀이 정하면 상수만 바꾼다.
 * 서버 컴포넌트이고 상태가 없다.
 */
export function TierBlock({
  solo,
  variant = TIER_VARIANT,
}: {
  solo: PlayerSoloRank | null;
  variant?: TierVariant;
}) {
  const summary = summarizeTier(solo?.accounts ?? [], solo?.recent);
  return variant === 'A' ? <TierA s={summary} /> : <TierB s={summary} />;
}
