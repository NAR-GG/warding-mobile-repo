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
  const w = worlds;
  const position = positionFromRole(detail.role);
  const rating = w?.rating ?? null;

  const lastOf = (name: string, source: 'solo' | 'worlds'): string => {
    const t =
      source === 'solo'
        ? latestTime(soloGames.filter((g) => g.championName === name).map((g) => g.endedAt))
        : latestTime((w?.matches ?? []).filter((g) => g.championName === name).map((g) => g.playedAt));
    return t === null ? '' : agoLabel(t, now);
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
        title="월즈 성적"
        sub={w === null ? undefined : `${w.games}경기 · ${w.wins}승 ${w.losses}패`}
      />

      {w === null || w.matches.length === 0 ? (
        <div className="pl-card pl-pending">경기 기록 집계 중</div>
      ) : (
        <>
          {w.stats.length > 0 ? <StatGrid stats={w.stats} position={position} /> : null}
          <SectionTitle title="경기별 기록" />
          <div className="pl-card">
            <ExpandList
              preview={GAMES_PREVIEW}
              moreLabel={`${w.matches.length - GAMES_PREVIEW}판 더 보기`}
              inCard
              items={w.matches.map((g, i) => (
                <ResultRow key={g.gameId || i} win={g.win} first={i === 0}>
                  <ChampionIcon name={g.championName} url={resolveImageUrl(g.championImageUrl, host)} size={34} />
                  <div className="pl-row__main">
                    <p className="pl-row__title">
                      <span className={g.win ? 'pl-win pl-strong' : 'pl-dim pl-strong'}>
                        {g.win ? '승리' : '패배'}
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
                          .filter((t) => t !== '')
                          .join('  ')}
                        {g.playedAt !== null ? (
                          <span className="pl-dim">{`  ${formatMonthDay(g.playedAt)}`}</span>
                        ) : null}
                      </span>
                    </p>
                    <p className="pl-row__sub">
                      <Kda k={g.kills} d={g.deaths} a={g.assists} />
                      <span className="pl-dim">{`  CS ${g.cs} · 딜 ${compactNumber(g.damage)}`}</span>
                    </p>
                  </div>
                  {g.rating !== null ? (
                    <div className="pl-row__rating">
                      <span className="pl-accent">
                        {oneDecimal(g.rating.average)}
                        <small>/5</small>
                      </span>
                      <small>팬 평점</small>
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
          <SectionTitle title="솔랭 vs 월즈 챔피언" />
          <ChampionSection
            solo={<div className="pl-champ-list">{sortChampions(champions, 'solo').map(championRow)}</div>}
            worlds={<div className="pl-champ-list">{sortChampions(champions, 'worlds').map(championRow)}</div>}
            total={champions.length}
            labels={{
              sortSolo: '솔랭순',
              sortWorlds: '월즈순',
              seeAll: `전체 ${champions.length}개 보기`,
              header: (
                <div className="pl-champ-row pl-champ-row--head">
                  <span>챔피언</span>
                  <span>솔랭</span>
                  <span>월즈</span>
                </div>
              ),
            }}
          />
        </>
      ) : null}

      {rating !== null && w !== null ? (
        <>
          <SectionTitle
            title="월즈 평점"
            sub={`월즈 ${w.games}경기 · ${formatCount(rating.count)}명`}
          />
          <div className="pl-card">
            <section className="rating-dist">
              <div className="rating-dist__summary">
                <strong className="rating-dist__average">{oneDecimal(rating.average)}</strong>
                <StarRating
                  rating={rating.average}
                  starSize={20}
                  label={`평균 별점 ${oneDecimal(rating.average)}점`}
                />
                <span className="rating-dist__count">총 {rating.count}명 참여</span>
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
  return (
    <div className="pl-card pl-statgrid">
      {stats.map((s) => {
        const rank = s.positionRank;
        const sub =
          rank !== null && position !== ''
            ? `${position} ${rank}위`
            : s.positionAvg !== null
              ? `대회 평균 ${statValue(s.key, s.positionAvg)}`
              : null;
        return (
          <div key={s.key} className="pl-statgrid__cell">
            <span className="pl-statgrid__label">{statLabel(s.key)}</span>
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
