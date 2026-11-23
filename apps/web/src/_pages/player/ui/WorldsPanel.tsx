import { useLocale, useTranslations } from 'next-intl';
import type { PlayerDetail, PlayerWorlds, PlayerWorldsStat } from 'warding-api';
import { StarRating } from 'warding-ui';

import {
  agoLabel,
  compactNumber,
  formatCount,
  formatMonthDay,
  latestTime,
  oneDecimal,
  positionFromRole,
  resolveImageUrl,
  sortChampions,
  statLabel,
  statValue,
} from '../lib/format';
import type { Locale } from '@/shared/i18n';

import { ChampionSection } from './ChampionSection';
import { ExpandList } from './ExpandList';
import { ChampionIcon, Kda, ResultRow, SectionTitle, TeamLogo, WinLoss } from './parts';
import { ReviewList } from './ReviewList';

const GAMES_PREVIEW = 5;
/** 처음 보이는 한줄평 수(Dart `reviewsPreview`). */
const REVIEWS_PREVIEW = 6;

/** 월즈 탭 — Dart `PlayerWorldsTab`. 상호작용은 펼침·정렬·한줄평 이어받기뿐이다. */
export function WorldsPanel({
  detail,
  worlds,
  soloGames,
  host,
  now,
}: {
  detail: PlayerDetail;
  worlds: PlayerWorlds | null;
  /** 챔피언 표의 '마지막 플레이' 를 구하려고 솔랭 게임 시각을 받는다. */
  soloGames: { championName: string; endedAt: Date | null }[];
  host: string;
  now: Date;
}) {
  const t = useTranslations('player');
  const locale = useLocale() as Locale;
  const w = worlds;
  const position = positionFromRole(detail.role, t);
  const rating = w?.rating ?? null;

  const lastOf = (name: string, source: 'solo' | 'worlds'): string => {
    const last =
      source === 'solo'
        ? latestTime(soloGames.filter((g) => g.championName === name).map((g) => g.endedAt))
        : latestTime((w?.matches ?? []).filter((g) => g.championName === name).map((g) => g.playedAt));
    return last === null ? '' : agoLabel(last, now, t);
  };

  const championRow = (c: PlayerWorlds['champions'][number]) => (
    <div key={c.championName} className="pl-champ-row">
      <span className="pl-champ-row__name">
        <ChampionIcon name={c.championName} url={resolveImageUrl(c.championImageUrl, host)} size={28} />
        <span>{c.championName}</span>
      </span>
      <span className="pl-champ-row__rec">
        <WinLoss wins={c.soloWins} losses={c.soloLosses} />
        {lastOf(c.championName, 'solo') !== '' ? (
          <small>{lastOf(c.championName, 'solo')}</small>
        ) : null}
      </span>
      <span className="pl-champ-row__rec">
        <WinLoss wins={c.worldsWins} losses={c.worldsLosses} />
        {lastOf(c.championName, 'worlds') !== '' ? (
          <small>{lastOf(c.championName, 'worlds')}</small>
        ) : null}
      </span>
    </div>
  );

  const champions = w?.champions ?? [];

  return (
    <>
      <SectionTitle
        title={t('worldsRecord')}
        sub={w === null ? undefined : t('worldsRecordSub', { games: w.games, wins: w.wins, losses: w.losses })}
      />

      {w === null || w.matches.length === 0 ? (
        <div className="pl-card pl-pending">{t('worldsPending')}</div>
      ) : (
        <>
          {w.stats.length > 0 ? <StatGrid stats={w.stats} position={position} /> : null}
          <SectionTitle title={t('worldsGames')} />
          <div className="pl-card">
            <ExpandList
              preview={GAMES_PREVIEW}
              moreLabel={t('soloMore', { count: w.matches.length - GAMES_PREVIEW })}
              inCard
              items={w.matches.map((g, i) => (
                <ResultRow key={g.gameId || i} win={g.win} first={i === 0}>
                  <ChampionIcon name={g.championName} url={resolveImageUrl(g.championImageUrl, host)} size={34} />
                  <div className="pl-row__main">
                    <p className="pl-row__title">
                      <span className={g.win ? 'pl-win pl-strong' : 'pl-dim pl-strong'}>
                        {g.win ? t('win') : t('loss')}
                      </span>
                      <span className="pl-dim"> · vs </span>
                      {g.opponentTeamCode !== '' || (g.opponentTeamImageUrl ?? '') !== '' ? (
                        <TeamLogo
                          code={g.opponentTeamCode}
                          url={resolveImageUrl(g.opponentTeamImageUrl, host)}
                          size={14}
                        />
                      ) : null}
                      <span className="pl-row__opp">
                        {[g.opponentTeamCode !== '' ? g.opponentTeamCode : g.opponentTeamName, g.stage]
                          .filter((x) => x !== '')
                          .join('  ')}
                        {g.playedAt !== null ? (
                          <span className="pl-dim">{`  ${formatMonthDay(g.playedAt, locale)}`}</span>
                        ) : null}
                      </span>
                    </p>
                    <p className="pl-row__sub">
                      <Kda k={g.kills} d={g.deaths} a={g.assists} />
                      <span className="pl-dim">{`  ${t('gameCsDamage', { cs: g.cs, damage: compactNumber(g.damage, locale) })}`}</span>
                    </p>
                  </div>
                  {g.rating !== null ? (
                    <div className="pl-row__rating">
                      <span className="pl-accent">
                        {oneDecimal(g.rating.average)}
                        <small>/5</small>
                      </span>
                      <small>{t('fanRating')}</small>
                    </div>
                  ) : null}
                </ResultRow>
              ))}
            />
          </div>
        </>
      )}

      {champions.length > 0 ? (
        <>
          <SectionTitle title={t('champions')} />
          <ChampionSection
            solo={<div className="pl-champ-list">{sortChampions(champions, 'solo').map(championRow)}</div>}
            worlds={<div className="pl-champ-list">{sortChampions(champions, 'worlds').map(championRow)}</div>}
            total={champions.length}
            labels={{
              sortSolo: t('sortSolo'),
              sortWorlds: t('sortWorlds'),
              seeAll: t('seeAllCount', { count: champions.length }),
              header: (
                <div className="pl-champ-row pl-champ-row--head">
                  <span>{t('colChampion')}</span>
                  <span>{t('colSolo')}</span>
                  <span>{t('colWorlds')}</span>
                </div>
              ),
            }}
          />
        </>
      ) : null}

      {rating !== null && w !== null ? (
        <>
          <SectionTitle
            title={t('worldsRating')}
            sub={t('worldsRatingSub', { games: w.games, count: formatCount(rating.count) })}
          />
          <div className="pl-card">
            <section className="rating-dist">
              <div className="rating-dist__summary">
                <strong className="rating-dist__average">{oneDecimal(rating.average)}</strong>
                <StarRating
                  rating={rating.average}
                  starSize={20}
                  label={t('avgStarAria', { value: oneDecimal(rating.average) })}
                />
                <span className="rating-dist__count">{t('totalParticipants', { count: rating.count })}</span>
              </div>
              <ul className="rating-dist__rows">
                {[5, 4, 3, 2, 1].map((score) => {
                  // Dart 는 비율을 반올림한 정수로 그린다(`(d[score] ?? 0).round()`).
                  const pct = Math.round(rating.distribution[score] ?? 0);
                  return (
                    <li key={score} className="rating-dist__row">
                      <span className="rating-dist__score">{score}</span>
                      <span className="rating-dist__track">
                        <span
                          className="rating-dist__fill"
                          style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                        />
                      </span>
                      <span className="rating-dist__percent">{pct}%</span>
                    </li>
                  );
                })}
              </ul>
            </section>
            <ReviewList
              playerId={detail.playerId}
              initial={rating.reviews.slice(0, REVIEWS_PREVIEW)}
              totalCount={rating.reviewCount}
            />
          </div>
        </>
      ) : null}
    </>
  );
}

/** 지표 3열 격자. 순위가 있으면 `{포지션} N위`, 없으면 `대회 평균 N`(Dart `_StatGrid`). */
function StatGrid({ stats, position }: { stats: PlayerWorldsStat[]; position: string }) {
  const t = useTranslations('player');
  return (
    <div className="pl-card pl-statgrid">
      {stats.map((s) => {
        const rank = s.positionRank;
        const sub =
          rank !== null && position !== ''
            ? t('statRank', { position, rank })
            : s.positionAvg !== null
              ? t('statAvg', { avg: statValue(s.key, s.positionAvg) })
              : null;
        return (
          <div key={s.key} className="pl-statgrid__cell">
            <span className="pl-statgrid__label">{statLabel(s.key, t)}</span>
            <strong className="pl-statgrid__value">{statValue(s.key, s.value)}</strong>
            {sub !== null ? (
              <span className={`pl-statgrid__sub${rank !== null && rank <= 3 ? ' pl-red' : ''}`}>{sub}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
