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
import { ChampionIcon, Kda, ResultRow, SectionTitle } from './parts';
import { WebLink } from '@/shared/ui';

const GAMES_PREVIEW = 5;

/** 솔랭 탭 — Dart `PlayerSoloTab`. 펼침 하나만 클라이언트다. */
export function SoloPanel({
  detail,
  solo,
  host,
  now,
}: {
  detail: PlayerDetail;
  solo: PlayerSoloRank | null;
  host: string;
  now: Date;
}) {
  const recent = solo?.recent;
  const games = solo?.games ?? [];

  return (
    <>
      {solo !== null && solo.accounts.length > 0 ? (
        <div className="pl-accounts">
          {solo.accounts.map((a) => (
            <AccountChip key={`${a.region}${a.riotId}`} account={a} />
          ))}
        </div>
      ) : null}

      {solo === null || recent === undefined || recent.games === 0 ? (
        <p className="pl-empty">최근 솔랭 기록이 없어요</p>
      ) : (
        <>
          <SectionTitle title={`최근 ${recent.games}판`} sub="최근 7일" />
          <RecentCard recent={recent} />

          {solo.champions.length > 0 ? (
            <>
              <SectionTitle title="모스트 챔피언" sub={`최근 ${recent.games}판`} />
              <div className="pl-card">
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
                          <small>{` ${c.games}판`}</small>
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
              </div>
            </>
          ) : null}

          {solo.metPlayers.length > 0 ? (
            <>
              <SectionTitle title="솔랭에서 만난 선수" sub="최근 7일" />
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
                  />
                ))}
              </div>
            </>
          ) : null}

          {games.length > 0 ? (
            <>
              <SectionTitle title="최근 솔랭" />
              <div className="pl-card">
                <ExpandList
                  preview={GAMES_PREVIEW}
                  moreLabel={`${games.length - GAMES_PREVIEW}판 더 보기`}
                  inCard
                  items={games.map((g, i) => (
                    <ResultRow key={g.gameId || i} win={g.win} first={i === 0}>
                      <ChampionIcon
                        name={g.championName}
                        url={resolveImageUrl(g.championImageUrl, host)}
                        size={34}
                      />
                      <div className="pl-row__main">
                        <p className="pl-row__title">
                          <span className={g.win ? 'pl-win' : 'pl-dim'}>{g.win ? '승리' : '패배'}</span>
                          {` · ${g.championName} · ${Math.floor(g.durationSeconds / 60)}분`}
                        </p>
                        <p className="pl-row__sub">
                          <Kda k={g.kills} d={g.deaths} a={g.assists} />
                          <span className="pl-dim">{`  KDA ${oneDecimal(gameKda(g.kills, g.deaths, g.assists))}`}</span>
                        </p>
                      </div>
                      <div className="pl-row__side">
                        <small>{agoLabel(g.endedAt, now)}</small>
                        {g.cheerTotal > 0 ? (
                          <span className="pl-accent pl-cheer">🔥 {formatCount(g.cheerTotal)}</span>
                        ) : null}
                      </div>
                    </ResultRow>
                  ))}
                />
              </div>
            </>
          ) : null}
        </>
      )}
    </>
  );
}

/** 계정 칩 — 라이브 점·지역·라이엇 ID·티어(Dart `_AccountChip`). */
function AccountChip({ account: a }: { account: PlayerSoloAccount }) {
  const crest = tierCrest(a.tier);
  return (
    <span className="pl-account">
      {a.live ? <span className="pl-live-dot pl-live-dot--small" aria-label="솔랭 중" /> : null}
      <span className="pl-region">{a.region}</span>
      <span className="pl-account__id">{a.riotId}</span>
      {a.tier !== null && a.tier !== '' ? (
        <span className="pl-account__tier">{crest !== null ? crest.label : a.tier}</span>
      ) : null}
    </span>
  );
}

/** 최근 전적 카드 — 전적·평균 KDA·하루 평균과 승패 막대(Dart `_RecentCard`). */
function RecentCard({ recent }: { recent: PlayerSoloRecent }) {
  const winRate = recent.games === 0 ? 0 : Math.round((recent.wins * 100) / recent.games);
  return (
    <section className="pl-card pl-recent">
      <div className="pl-recent__cols">
        <div>
          <span className="pl-recent__label">전적</span>
          <strong className="pl-recent__big">{`${recent.wins}승 ${recent.losses}패`}</strong>
          <span className="pl-win pl-recent__foot">{`승률 ${winRate}%`}</span>
        </div>
        <div>
          <span className="pl-recent__label">평균 KDA</span>
          <strong className="pl-recent__big">{oneDecimal(recent.kda)}</strong>
          <span className="pl-recent__foot">
            {`${oneDecimal(recent.avgKills)} / ${oneDecimal(recent.avgDeaths)} / ${oneDecimal(recent.avgAssists)}`}
          </span>
        </div>
        <div>
          <span className="pl-recent__label">하루 평균</span>
          <strong className="pl-recent__big">{`${oneDecimal(recent.gamesPerDay)}판`}</strong>
          <span className="pl-recent__foot">{`한 판 ${Math.floor(recent.avgDurationSeconds / 60)}분`}</span>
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
            <span>{`${recent.results.length}판 전`}</span>
            <span>최근</span>
          </div>
        </>
      ) : null}
    </section>
  );
}

/** 만난 선수 카드 — 누르면 그 선수 페이지(웹 안의 이동). */
function MetCard({
  met: m,
  nextOpponent,
  host,
  now,
}: {
  met: PlayerMet;
  nextOpponent: boolean;
  host: string;
  now: Date;
}) {
  const photo = resolveImageUrl(m.playerImageUrl, host);
  const record = (label: string, games: number, wins: number, losses: number) => (
    <p className="pl-met__rec">
      {`${label}  ${games}판 · `}
      <span className="pl-win pl-strong">{`${wins}승`}</span>
      {losses > 0 ? ` ${losses}패` : ''}
    </p>
  );
  return (
    <WebLink href={`/player/${m.playerId}`} className="pl-met">
      <div className="pl-met__head">
        {photo !== null && photo !== '' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pl-met__face" src={photo} alt="" loading="lazy" />
        ) : (
          <span className="pl-met__face" aria-hidden="true" />
        )}
        <div>
          <strong className="pl-met__name">{m.playerName}</strong>
          <span className="pl-met__team">
            {m.teamCode}
            {nextOpponent ? <em className="pl-met__next">다음 상대</em> : null}
          </span>
        </div>
      </div>
      {m.sameTeamGames > 0 ? record('같은 편', m.sameTeamGames, m.sameTeamWins, m.sameTeamGames - m.sameTeamWins) : null}
      {m.opponentGames > 0 ? record('상대', m.opponentGames, m.opponentWins, m.opponentLosses) : null}
      {m.lastMetAt !== null ? <p className="pl-met__last">{`마지막 ${agoLabel(m.lastMetAt, now)}`}</p> : null}
    </WebLink>
  );
}
