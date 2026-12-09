import { useTranslations } from 'next-intl';
import type {
  PlayerDetail,
  PlayerMet,
  PlayerSoloAccount,
  PlayerSoloRank,
  PlayerSoloRecent,
} from 'warding-api';

import {
  agoLabel,
  formatCount,
  gameKda,
  oneDecimal,
  resolveImageUrl,
  tierCrest,
} from '../lib/format';
import { ExpandList } from './ExpandList';
import { ChampionIcon, FireIcon, Kda, ResultRow, SectionTitle, SoloFace } from './parts';
import { Card } from 'warding-ui';

import { WebLink } from '@/shared/web-link';

const GAMES_PREVIEW = 5;

/** 솔랭 탭 — Dart `PlayerSoloTab`. 펼침 하나만 클라이언트다. */
export function SoloPanel({
  detail,
  solo,
  host,
  now,
  utcOffset,
}: {
  detail: PlayerDetail;
  solo: PlayerSoloRank | null;
  host: string;
  now: Date;
  /** 기기 UTC 오프셋(분) — 7일 넘은 날짜 표기용. 서버 컴포넌트 부모가 쿠키에서 읽어 넘긴다. 생략하면 KST. */
  utcOffset?: number;
}) {
  const t = useTranslations('player');
  const recent = solo?.recent;
  const games = solo?.games ?? [];

  return (
    <>
      {solo !== null && solo.accounts.length > 0 ? (
        <div className="pl-accounts" data-testid="player-accounts">
          {solo.accounts.map((a) => (
            <AccountChip key={`${a.region}${a.riotId}`} account={a} />
          ))}
        </div>
      ) : null}

      {solo === null || recent === undefined || recent.games === 0 ? (
        <p className="pl-empty">{t('soloEmpty')}</p>
      ) : (
        <>
          <SectionTitle title={t('soloRecent', { count: recent.games })} sub={t('recent7d')} />
          <RecentCard recent={recent} />

          {solo.champions.length > 0 ? (
            <>
              <SectionTitle title={t('mostPlayed')} sub={t('soloRecent', { count: recent.games })} />
              <Card>
                {solo.champions.map((c, i) => {
                  const rate = c.games === 0 ? 0 : c.wins / c.games;
                  return (
                    <div key={c.championName} className={`pl-most${i === 0 ? ' pl-most--first' : ''}`}>
                      <ChampionIcon
                        name={c.championName}
                        url={resolveImageUrl(c.championImageUrl, host)}
                        size={34}
                      />
                      <div className="pl-most__main">
                        <p className="pl-most__name">
                          {c.championName}
                          <small>{` ${t('gamesCount', { count: c.games })}`}</small>
                        </p>
                        <span className="pl-bar" aria-hidden="true">
                          <span
                            className={`pl-bar__fill${rate > 0.5 ? ' pl-bar__fill--win' : ''}`}
                            style={{ width: `${Math.round(rate * 100)}%` }}
                          />
                        </span>
                      </div>
                      <div className="pl-most__side">
                        <strong className={rate > 0.5 ? 'pl-win' : 'pl-dim'}>{Math.round(rate * 100)}%</strong>
                        <small>KDA {oneDecimal(c.kda)}</small>
                      </div>
                    </div>
                  );
                })}
              </Card>
            </>
          ) : null}

          {solo.metPlayers.length > 0 ? (
            <>
              <SectionTitle title={t('metTitle')} sub={t('recent7d')} />
              <div className="pl-met-list">
                {solo.metPlayers.map((m) => (
                  <MetCard
                    key={m.playerId}
                    met={m}
                    nextOpponent={
                      m.teamCode !== null &&
                      m.teamCode === detail.nextMatch?.opponent.teamCode
                    }
                    host={host}
                    now={now}
                    utcOffset={utcOffset}
                  />
                ))}
              </div>
            </>
          ) : null}

          {games.length > 0 ? (
            <>
              <SectionTitle title={t('soloGamesTitle')} />
              <ExpandList
                  preview={GAMES_PREVIEW}
                  moreLabel={t('soloMore', { count: games.length - GAMES_PREVIEW })}
                  cardItems
                  items={games.map((g, i) => (
                    <ResultRow key={g.gameId || i} win={g.win} first={i === 0}>
                      <ChampionIcon
                        name={g.championName}
                        url={resolveImageUrl(g.championImageUrl, host)}
                        size={34}
                      />
                      <div className="pl-row__main">
                        <p className="pl-row__title pl-row__title--solo">
                          <span className={g.win ? 'pl-win' : 'pl-dim'}>{g.win ? t('win') : t('loss')}</span>
                          {` · ${t('gameLine', { champion: g.championName, minutes: Math.floor(g.durationSeconds / 60) })}`}
                        </p>
                        <p className="pl-row__sub">
                          <Kda k={g.kills} d={g.deaths} a={g.assists} />
                          <span className="pl-dim">{`  KDA ${oneDecimal(gameKda(g.kills, g.deaths, g.assists))}`}</span>
                        </p>
                      </div>
                      <div className="pl-row__side">
                        <small>{agoLabel(g.endedAt, now, t, utcOffset)}</small>
                        {g.cheerTotal > 0 ? (
                          <span className="pl-row__cheer">
                            <FireIcon />
                            {formatCount(g.cheerTotal)}
                          </span>
                        ) : null}
                      </div>
                    </ResultRow>
                  ))}
                />
            </>
          ) : null}
        </>
      )}
    </>
  );
}

/** 계정 칩 — 라이브 점·지역·라이엇 ID·티어(Dart `_AccountChip`). */
function AccountChip({ account: a }: { account: PlayerSoloAccount }) {
  const t = useTranslations('player');
  const crest = tierCrest(a.tier);
  return (
    <span className="pl-account">
      {a.live ? <span className="pl-account__dot" role="img" aria-label={t('liveAria')} /> : null}
      <span className="pl-region">{a.region}</span>
      <span className="pl-account__id">{a.riotId}</span>
      {a.tier !== null && a.tier !== '' ? (
        crest !== null ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pl-account__crest" src={`/images/tiers/${crest.asset}.webp`} alt="" />
            <span className="pl-account__tier pl-account__tier--crest">{crest.label}</span>
          </>
        ) : (
          <span className="pl-account__tier">{a.tier}</span>
        )
      ) : null}
    </span>
  );
}

/** 최근 전적 카드 — 전적·평균 KDA·하루 평균과 승패 막대(Dart `_RecentCard`). */
function RecentCard({ recent }: { recent: PlayerSoloRecent }) {
  const t = useTranslations('player');
  const winRate = recent.games === 0 ? 0 : Math.round((recent.wins * 100) / recent.games);
  return (
    <Card as="section" className="pl-recent">
      <div className="pl-recent__cols">
        <div>
          <span className="pl-recent__label">{t('record')}</span>
          <strong className="pl-recent__big">{t('winLoss', { wins: recent.wins, losses: recent.losses })}</strong>
          <span className="pl-win pl-recent__foot">{t('winRate', { percent: winRate })}</span>
        </div>
        <div>
          <span className="pl-recent__label">{t('avgKda')}</span>
          <strong className="pl-recent__big">{oneDecimal(recent.kda)}</strong>
          <span className="pl-recent__foot">
            {`${oneDecimal(recent.avgKills)} / ${oneDecimal(recent.avgDeaths)} / ${oneDecimal(recent.avgAssists)}`}
          </span>
        </div>
        <div>
          <span className="pl-recent__label">{t('perDay')}</span>
          <strong className="pl-recent__big">{t('perDayValue', { count: oneDecimal(recent.gamesPerDay) })}</strong>
          <span className="pl-recent__foot">{t('avgDuration', { minutes: Math.floor(recent.avgDurationSeconds / 60) })}</span>
        </div>
      </div>
      {recent.results.length > 0 ? (
        <>
          <div className="pl-results" aria-hidden="true">
            {recent.results.map((win, i) => (
              <span key={i} className={`pl-results__bar${win ? ' pl-results__bar--win' : ''}`} />
            ))}
          </div>
          <div className="pl-results__legend">
            <span>{t('oldest', { count: recent.results.length })}</span>
            <span>{t('latest')}</span>
          </div>
        </>
      ) : null}
    </Card>
  );
}

/** 만난 선수 카드 — 누르면 그 선수 페이지(웹 안의 이동). */
function MetCard({
  met: m,
  nextOpponent,
  host,
  now,
  utcOffset,
}: {
  met: PlayerMet;
  nextOpponent: boolean;
  host: string;
  now: Date;
  utcOffset?: number | undefined;
}) {
  const t = useTranslations('player');
  const photo = resolveImageUrl(m.playerImageUrl, host);
  const record = (label: string, games: number, wins: number, losses: number) => (
    <p className="pl-met__rec">
      {`${label}  ${t('gamesCount', { count: games })} · `}
      <span className="pl-win pl-strong">{t('metWins', { wins })}</span>
      {losses > 0 ? ` ${t('metLosses', { losses })}` : ''}
    </p>
  );
  return (
    <WebLink href={`/player/${m.playerId}`} className="pl-met">
      <div className="pl-met__head">
        <SoloFace name={m.playerName} url={photo} />
        <div className="pl-met__who">
          <strong className="pl-met__name">{m.playerName}</strong>
          <span className="pl-met__team">
            {m.teamCode !== null ? <span className="pl-met__code">{m.teamCode}</span> : null}
            {nextOpponent ? <em className="pl-met__next">{t('nextOpponent')}</em> : null}
          </span>
        </div>
      </div>
      {m.sameTeamGames > 0 ? record(t('sameTeam'), m.sameTeamGames, m.sameTeamWins, m.sameTeamGames - m.sameTeamWins) : null}
      {m.opponentGames > 0 ? record(t('opponent'), m.opponentGames, m.opponentWins, m.opponentLosses) : null}
      {m.lastMetAt !== null ? <p className="pl-met__last">{t('metLast', { ago: agoLabel(m.lastMetAt, now, t, utcOffset) })}</p> : null}
    </WebLink>
  );
}
