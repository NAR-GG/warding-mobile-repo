import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Ad, ChampionTeam, GameRatings, MatchChampionPick, MatchLiveEvents, RatingPlayer, ScheduleMatch, TeamObjectives } from 'warding-api';
import { StarRating } from 'warding-ui';

import { WebLink } from '@/shared/web-link';
import { AdBanner } from '@/widgets/cheer-ad-banner';

import { championImage, laneKey } from '../lib/assets';
import { dragonAsset, formatGold } from '../lib/derive';
import { animateScrollTo, easeOut } from '../lib/scroll';
import { RatingSkeleton } from './RatingSkeleton';

import { PlayerBuilds } from './PlayerBuilds';
import { PlayerStats } from './PlayerStats';

type Common = { locked: boolean; loading: boolean };

/** 잠금·빈 상태 — 네이티브 `MatchDetailLockedEmpty`(자물쇠 + 문구, 위아래 80). */
function Locked({ children }: { children: string }) {
  return (
    <div className="md-locked">
      <img src="/icons/lock-off.svg" alt="" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

/** [toc] 는 목차(`MatchToc`)가 위치를 재는 섹션 번호 — 경기 데이터 탭의 5개 헤더만 갖는다. */
function SectionHeader({ label, toc }: { label: string; toc?: number }) {
  return <h2 className="md-sec" data-toc={toc}>{label}</h2>;
}

function BanTile({ url }: { url: string | null }) {
  return <li className="md-ban">{url ? <img src={url} alt="" loading="lazy" /> : null}<i aria-hidden="true" /></li>;
}

function PickTile({ url, player }: { url: string | null; player: string }) {
  return (
    <li className="md-pt">
      {url ? <img src={url} alt="" loading="lazy" /> : null}
      <span className="md-pt__shade" aria-hidden="true" />
      <span className="md-pt__name">
        {/* 네이티브는 폭 60 에서 'GEN Kiin' 이 항상 두 줄로 꺾인다(폰트가 더 넓다). 웹은 짧은 이름이 한 줄에
            들어가 어긋나므로 첫 공백에서 명시적으로 꺾는다. */}
        {player.includes(' ') ? (
          <>
            {player.slice(0, player.indexOf(' '))}
            <br />
            {player.slice(player.indexOf(' ') + 1)}
          </>
        ) : (
          player
        )}
      </span>
    </li>
  );
}

/** 네이티브 `_TeamPickFrame` — 블루는 밴→픽→팀줄, 레드는 팀줄→픽→밴(오른쪽 정렬). */
function TeamFrame({ side, team, name, version }: { side: 'BLUE' | 'RED'; team: ChampionTeam; name: string; version: string }) {
  const blue = side === 'BLUE';
  const bans = team.bans.map((x) => x.championImageUrl ?? null);
  const hasBan = bans.some((u) => u !== null && u !== '');
  const bansRow = hasBan ? <ul className="md-bans2">{bans.map((u, i) => <BanTile key={i} url={u} />)}</ul> : null;
  const picksRow = (
    <ul className="md-picks2">
      {team.picks.map((p, i) => <PickTile key={i} url={championImage(p.championImageUrl, p.championName, version)} player={p.playerName} />)}
    </ul>
  );
  const meta = (
    <div className="md-meta">
      {blue ? <span className="md-team__side md-team__side--blue">BLUE</span> : null}
      <strong>{name}</strong>
      {blue ? null : <span className="md-team__side md-team__side--red">RED</span>}
    </div>
  );
  return (
    <div className={`md-frame ${blue ? 'md-frame--blue' : 'md-frame--red'}`}>
      {blue ? <>{bansRow}{picksRow}{meta}</> : <>{meta}{picksRow}{bansRow}</>}
    </div>
  );
}

/** 챔피언 픽 보드 — 네이티브 `MatchDetailChampionPickSection`. */
function PickBoard({ data, blueName, redName, version }: { data: MatchChampionPick; blueName: string; redName: string; version: string }) {
  const hasBan = data.blueTeam.bans.some((x) => x.championImageUrl);
  return (
    <div className="md-board">
      <TeamFrame side="BLUE" team={data.blueTeam} name={blueName} version={version} />
      <TeamFrame side="RED" team={data.redTeam} name={redName} version={version} />
      <span className={`md-vs${hasBan ? '' : ' md-vs--nobans'}`} aria-hidden="true">vs</span>
    </div>
  );
}

function Bar({ label, blue, red, fmt = String }: { label: string; blue: number; red: number; fmt?: (n: number) => string }) {
  const total = blue + red;
  const pct = total === 0 ? 50 : (blue / total) * 100;
  return (
    <div className="md-bar">
      <span>{fmt(blue)}</span>
      <span className="md-bar__mid">
        <em>{label}</em>
        <i style={{ ['--blue' as string]: `${pct}%` }} />
      </span>
      <span>{fmt(red)}</span>
    </div>
  );
}

/** 오브젝트 한 줄 — 좌우 58 고정폭 블록(아이콘·숫자)과 가운데 라벨. Dart `_ObjectiveRow`. */
function ObjRow({ icon, label, left, right }: { icon: string; label: string; left: number; right: number }) {
  return (
    <div className="md-objs__row">
      <span className="md-objs__side">
        <img src={icon} alt="" />
        {left}
      </span>
      <span className="md-objs__label">{label}</span>
      <span className="md-objs__side md-objs__side--r">
        {right}
        <img src={icon} alt="" />
      </span>
    </div>
  );
}

/** Objectives 섹션 — Dart `MatchDetailObjectivesSection`(라벨은 Dart 처럼 한국어 고정). */
function ObjectivesSection({ blue, red }: { blue: TeamObjectives; red: TeamObjectives }) {
  return (
    <div className="md-objs">
      <div className="md-objs__box">
        <ObjRow icon="/icons/nar-icon-dragon.svg" label="드래곤" left={blue.dragons} right={red.dragons} />
        <div className="md-objs__types">
          <span>{blue.dragonTypes.map((dt, i) => <img key={i} src={dragonAsset(dt)} alt="" />)}</span>
          <span>{red.dragonTypes.map((dt, i) => <img key={i} src={dragonAsset(dt)} alt="" />)}</span>
        </div>
        <ObjRow icon="/icons/nar-icon-elder-dragon.svg" label="장로" left={blue.elders} right={red.elders} />
        <ObjRow icon="/icons/nar-icon-baron.svg" label="바론" left={blue.barons} right={red.barons} />
        <ObjRow icon="/icons/nar-icon-turret.svg" label="타워" left={blue.towers} right={red.towers} />
        <ObjRow icon="/icons/nar-icon-inhibitor.svg" label="억제기" left={blue.inhibitors} right={red.inhibitors} />
      </div>
    </div>
  );
}

type SideInfo = { blue: { teamName: string; teamCode?: string | null }; red: { teamName: string; teamCode?: string | null } };

/** 경기 데이터 탭 — Champion Pick · Player Stats · Team Summary · Objectives · Player Builds. */
export function PickPanel({
  data,
  locked,
  loading,
  side,
  winnerCode,
  version,
  ad,
}: Common & { data: MatchChampionPick | null; match: ScheduleMatch; side: SideInfo; winnerCode: string | null; version: string; ad: Ad | null }) {
  const t = useTranslations('matchDetail');
  const [sel, setSel] = useState<{ blue: boolean; index: number }>({ blue: true, index: 0 });
  if (locked) return <Locked>{t('matchDataAfterMatch')}</Locked>;
  if (data === null) return loading ? <div className="md-skel" aria-hidden="true" /> : <Locked>{t('championPickAfterMatchAlt')}</Locked>;
  const wards = (tm: ChampionTeam): [number, number] => [
    tm.picks.reduce((s, p) => s + p.wardsPlaced, 0),
    tm.picks.reduce((s, p) => s + p.wardsDestroyed, 0),
  ];
  const [bw, bk] = wards(data.blueTeam);
  const [rw, rk] = wards(data.redTeam);
  const b = data.blueTeam.summary;
  const r = data.redTeam.summary;
  const blueCode = side.blue.teamCode || data.blueTeam.teamCode || '';
  const redCode = side.red.teamCode || data.redTeam.teamCode || '';
  const blueWon = winnerCode ? (winnerCode === blueCode ? true : winnerCode === redCode ? false : null) : null;
  const pick = (blue: boolean, index: number) => {
    setSel({ blue, index });
    // 네이티브 `_selectBuildPlayer` 도 Player Builds 헤더로 스크롤한다.
    // (300ms easeOut, 헤더가 탭바 밑 선에 걸리도록 — 스냅이 마저 맞춰 주는 자리다.)
    const header = document.getElementById('md-builds');
    const bar = document.querySelector('.md-tabs');
    if (header) animateScrollTo(header.getBoundingClientRect().top + window.scrollY - (bar?.getBoundingClientRect().bottom ?? 0), 300, easeOut);
  };
  return (
    <div className="md-panel">
      <SectionHeader label="Champion Pick" toc={0} />
      <PickBoard data={data} blueName={side.blue.teamName} redName={side.red.teamName} version={version} />
      <AdBanner ad={ad} variant="match" />
      <SectionHeader label="Player Stats" toc={1} />
      <PlayerStats blueCode={blueCode} redCode={redCode} blueWon={blueWon} blue={data.blueTeam.picks} red={data.redTeam.picks} version={version} onSelect={pick} />
      <div className="md-gap8" />
      <SectionHeader label="Team Summary" toc={2} />
      <Bar label={t('kill')} blue={b.kills} red={r.kills} />
      <Bar label={t('gold')} blue={b.totalGoldEarned} red={r.totalGoldEarned} fmt={formatGold} />
      <Bar label={t('wardsPlaced')} blue={bw} red={rw} />
      <Bar label={t('wardsDestroyed')} blue={bk} red={rk} />
      <div className="md-gap8" />
      <SectionHeader label="Objectives" toc={3} />
      <ObjectivesSection blue={data.objectives.blueTeam} red={data.objectives.redTeam} />
      <div className="md-gap8" />
      <div id="md-builds"><SectionHeader label="Player Builds" toc={4} /></div>
      <PlayerBuilds
        blue={data.blueTeam.picks}
        red={data.redTeam.picks}
        blueCode={blueCode}
        redCode={redCode}
        blueSide={sel.blue}
        index={sel.index}
        version={version}
        onSelect={(blue, index) => setSel({ blue, index })}
      />
    </div>
  );
}

/** 오브젝트 이벤트의 이미지(Dart `objectiveAsset`). 모르면 null. */
function objectiveAsset(type: string, sub: string | null): string | null {
  switch (type) {
    case 'dragon':
      return dragonAsset(sub);
    case 'baron':
      return '/images/objectives/baron.png';
    case 'tower':
      return '/images/objectives/turret.png';
    case 'inhibitor':
      return '/images/objectives/inhibitor.png';
    case 'nexus':
      return '/images/objectives/nexus.png';
    default:
      return null;
  }
}

type Actor = { name: string; kind: 'champion' | 'team' | 'objective'; img: string | null };

function ActorView({ a, left }: { a: Actor; left: boolean }) {
  const icon = (
    <span className={`mde-ico mde-ico--${a.kind}`}>{a.img ? <img src={a.img} alt="" loading="lazy" /> : null}</span>
  );
  const text = <span className={`mde-name${a.kind === 'objective' ? ' is-obj' : ''}`}>{a.name}</span>;
  return <span className={`mde-actor${left ? ' is-left' : ''}`}>{left ? <>{text}{icon}</> : <>{icon}{text}</>}</span>;
}

/** 라이브 이벤트 탭 — 네이티브 `MatchDetailLiveEventSection`(위쪽 상태 줄 + 타임라인). */
export function EventsPanel({
  data,
  locked,
  loading,
  status,
  onReload,
  version,
}: Common & { data: MatchLiveEvents | null; status: 'LIVE' | 'ENDED' | 'SCHEDULED' | undefined; onReload: () => void; version: string }) {
  const t = useTranslations('matchDetail');
  if (locked) return <Locked>{t('liveEventAfterMatch')}</Locked>;
  const events = data?.events ?? [];
  const label = loading
    ? t('loadingLiveEvents')
    : status === 'ENDED'
      ? t('matchEnded')
      : status === 'SCHEDULED'
        ? t('matchScheduled')
        : t('matchInProgress');
  const objLabel = (type: string, sub: string | null): string => {
    switch (type) {
      case 'dragon':
        return sub && sub.trim() !== '' ? t('subDragon', { sub: sub.trim() }) : t('dragon');
      case 'baron':
        return t('baron');
      case 'tower':
        return t('tower');
      case 'inhibitor':
        return t('inhibitor');
      case 'nexus':
        return t('nexus');
      default:
        return sub ?? '';
    }
  };
  const rows = events.map((e) => {
    if (e.type === 'kill') {
      const k: Actor = { name: e.killer?.playerName ?? '', kind: 'champion', img: championImage(e.killer?.championImageUrl, e.killer?.championName, version) };
      const v: Actor = { name: e.victim?.playerName ?? '', kind: 'champion', img: championImage(e.victim?.championImageUrl, e.victim?.championName, version) };
      return { time: e.gameTime, source: k, target: v };
    }
    const side = (e.teamSide ?? '').toLowerCase();
    const logo = side === 'blue' ? data?.blueTeamImageUrl : side === 'red' ? data?.redTeamImageUrl : null;
    const asset = objectiveAsset(e.type, e.subType);
    return {
      time: e.gameTime,
      source: { name: e.teamName ?? '', kind: 'team', img: logo ?? null } as Actor,
      target: { name: objLabel(e.type, e.subType), kind: 'objective', img: asset } as Actor,
    };
  });
  return (
    <div className="mde">
      <button type="button" className={`mde-reload${loading ? ' is-loading' : ''}`} onClick={onReload}>
        <img src="/icons/reload.svg" alt="" aria-hidden="true" />
        <span>{label}</span>
      </button>
      {loading && rows.length === 0 ? <div className="mde-skel" aria-hidden="true" /> : null}
      {rows.length === 0 && !loading ? (
        <Locked>{data === null ? t('eventsLoadFailed') : t('eventDuringMatch')}</Locked>
      ) : (
        rows.map((r, i) => (
          <div key={i}>
            <div className="mde-row">
              <i className={`mde-tl${i === 0 ? ' is-first' : ''}${i === rows.length - 1 ? ' is-last' : ''}${i === 0 ? ' is-latest' : ''}`} aria-hidden="true" />
              <time className={i === 0 ? 'is-latest' : ''}>{r.time}</time>
              <span className="mde-pair">
                <ActorView a={r.source} left />
                <img className="mde-vs" src="/icons/nar-icon-set2.svg" alt="" aria-hidden="true" />
                <ActorView a={r.target} left={false} />
              </span>
            </div>
            {i < rows.length - 1 ? <div className="mde-link"><i /></div> : null}
          </div>
        ))
      )}
    </div>
  );
}

function PlayerRow({ p, i, gameId, query }: { p: RatingPlayer; i: number; gameId: string; query: string }) {
  const t = useTranslations('matchDetail');
  const key = laneKey(p.role);
  return (
    <WebLink className={`mdr-row${i % 2 === 0 ? ' is-filled' : ''}`} href={`/rating/${encodeURIComponent(gameId)}/${p.participantId}${query}`}>
      <span className="mdr-who">
        <span className="mdr-mini">{p.playerImageUrl ? <img src={p.playerImageUrl} alt="" loading="lazy" /> : null}</span>
        <span className="mdr-names">
          <strong>{p.playerName}</strong>
          <span>{key ? t(key) : p.role}</span>
        </span>
      </span>
      <span className="mdr-score">
        <StarRating rating={p.averageRating} />
        <strong>{t('playerRatingWithCount', { rating: p.averageRating.toFixed(1), count: p.ratingCount })}</strong>
      </span>
    </WebLink>
  );
}

function TeamRatingBlock({ name, side, players, gameId, query }: { name: string; side: 'BLUE' | 'RED'; players: RatingPlayer[]; gameId: string; query: string }) {
  return (
    <section className="mdr-team">
      <h3 className={side === 'BLUE' ? 'is-blue' : 'is-red'}>{`${name}(${side})`}</h3>
      {players.map((p, i) => <PlayerRow key={p.participantId} p={p} i={i} gameId={gameId} query={query} />)}
    </section>
  );
}

/** 선수 평점 탭 — 네이티브 `MatchDetailPlayerRatingSection`(배너 · 전체 평점 · 팀별 선수 줄). */
export function RatingPanel({
  data,
  gameId,
  matchId,
  locked,
  loading,
  set,
  blueName,
  redName,
}: Common & { data: GameRatings | null; gameId: string; matchId: string; set: number; blueName: string; redName: string }) {
  const t = useTranslations('matchDetail');
  // 선수 평점 화면의 세트 드롭다운이 쓴다(네이티브가 `sets`·`games` 를 넘기는 것과 같다).
  const query = `?match=${encodeURIComponent(matchId)}&set=${set}`;
  if (locked) return <Locked>{t('playerRatingAfterMatch')}</Locked>;
  if (data === null) return loading ? <RatingSkeleton /> : <Locked>{t('ratingLoadFailed')}</Locked>;
  const team = (s: 'BLUE' | 'RED') => data.teams.find((x) => x.teamSide.toUpperCase() === s);
  const blue = team('BLUE');
  const red = team('RED');
  const bn = blue?.teamName || blueName || 'BLUE';
  const rn = red?.teamName || redName || 'RED';
  const players = (s: 'BLUE' | 'RED') => data.players.filter((p) => p.teamSide.toUpperCase() === s);
  const hasMine = data.players.some((p) => p.myRating > 0);
  const setText = t('setLabel', { order: set });
  const Col = ({ s, name, tm }: { s: 'BLUE' | 'RED'; name: string; tm: typeof blue }) => (
    <div className="mdr-col">
      <span className={`md-team__side ${s === 'BLUE' ? 'md-team__side--blue' : 'md-team__side--red'}`}>{s}</span>
      <strong className="mdr-col__name">{name}</strong>
      <span className="mdr-col__avg">{(tm?.averageRating ?? 0).toFixed(1)}</span>
      <StarRating rating={tm?.averageRating ?? 0} />
      <span className="mdr-col__cnt">{t('totalParticipants', { count: tm?.ratingCount ?? 0 })}</span>
    </div>
  );
  return (
    <div className="mdr">
      {hasMine ? null : (
        <div className="mdr-banner">
          <img src="/icons/stars.svg" alt="" aria-hidden="true" />
          <span>{t('setEndedLeaveRating', { setText })}</span>
        </div>
      )}
      <div className="mdr-overall">
        <p>{t('allPlayerRatingForSet', { setTitle: `SET ${set}` })}</p>
        <div className="mdr-cols">
          <Col s="BLUE" name={bn} tm={blue} />
          <i />
          <Col s="RED" name={rn} tm={red} />
        </div>
      </div>
      <TeamRatingBlock name={bn} side="BLUE" players={players('BLUE')} gameId={gameId} query={query} />
      <TeamRatingBlock name={rn} side="RED" players={players('RED')} gameId={gameId} query={query} />
    </div>
  );
}

