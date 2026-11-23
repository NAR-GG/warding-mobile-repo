import { useTranslations } from 'next-intl';
import type { ChampionPick, ChampionTeam, GameRatings, MatchChampionPick, MatchLiveEvents, ScheduleMatch, TeamObjectives } from 'warding-api';

import { WebLink } from '@/shared/ui';

import { dragonAsset, formatGold } from '../lib/derive';

type Common = { locked: boolean; loading: boolean };

function Notice({ children }: { children: string }) {
  return <p className="md-empty">{children}</p>;
}

const POS: Record<string, string> = { top: 'TOP', jungle: 'JUG', mid: 'MID', bot: 'ADC', support: 'SUP' };

function PickRow({ p }: { p: ChampionPick }) {
  const t = useTranslations('matchDetail');
  const kda = `${p.kills}/${p.deaths}/${p.assists}`;
  return (
    <li className="md-pick">
      <span className="md-pick__pos">{POS[p.position] ?? p.position.toUpperCase()}</span>
      {p.championImageUrl ? <img className="md-pick__img" src={p.championImageUrl} alt={p.championName} loading="lazy" /> : <span className="md-pick__img" />}
      <span className="md-pick__who">
        <strong>{p.playerName}</strong>
        <span>Lv.{p.level} · CS {p.creepScore} · {formatGold(p.totalGoldEarned)}</span>
      </span>
      <span className="md-pick__kda">
        {kda}
        <small>{t('kpDamage', { kp: Math.round(p.killParticipation * 100), damage: Math.round(p.championDamageShare * 100) })}</small>
      </span>
      <span className="md-pick__items">
        {p.itemImageUrls.slice(0, 7).map((u, i) => <img key={i} src={u} alt="" loading="lazy" />)}
      </span>
    </li>
  );
}

function TeamBlock({ team, name }: { team: ChampionTeam; name: string }) {
  return (
    <div className="md-teamblock">
      <h3 className="md-h">{team.teamCode ?? name}</h3>
      <ul className="md-picks">{team.picks.map((p, i) => <PickRow key={i} p={p} />)}</ul>
    </div>
  );
}

function SectionHeader({ label }: { label: string }) {
  return <h2 className="md-sec">{label}</h2>;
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
function TeamFrame({ side, team, name }: { side: 'BLUE' | 'RED'; team: ChampionTeam; name: string }) {
  const blue = side === 'BLUE';
  const bans = team.bans.map((x) => x.championImageUrl ?? null);
  const hasBan = bans.some((u) => u !== null && u !== '');
  const bansRow = hasBan ? <ul className="md-bans2">{bans.map((u, i) => <BanTile key={i} url={u} />)}</ul> : null;
  const picksRow = <ul className="md-picks2">{team.picks.map((p, i) => <PickTile key={i} url={p.championImageUrl ?? null} player={p.playerName} />)}</ul>;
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
function PickBoard({ data, blueName, redName }: { data: MatchChampionPick; blueName: string; redName: string }) {
  const hasBan = data.blueTeam.bans.some((x) => x.championImageUrl);
  return (
    <div className="md-board">
      <TeamFrame side="BLUE" team={data.blueTeam} name={blueName} />
      <TeamFrame side="RED" team={data.redTeam} name={redName} />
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

function Objectives({ o }: { o: TeamObjectives }) {
  const t = useTranslations('matchDetail');
  return (
    <span className="md-obj">
      <span>{o.dragonTypes.map((dt, i) => <img key={i} src={dragonAsset(dt)} alt="" />)}</span>
      <span><img src="/images/objectives/baron.png" alt={t('baron')} />{o.barons}</span>
      <span><img src="/images/objectives/turret.png" alt={t('tower')} />{o.towers}</span>
      <span><img src="/images/objectives/inhibitor.png" alt={t('inhibitor')} />{o.inhibitors}</span>
    </span>
  );
}

/** 챔피언 픽 탭 — 밴·픽·오브젝트·팀 요약. 룬·아이템 상세 빌드는 아직 옮기지 않았다. */
export function PickPanel({ data, locked, loading, side }: Common & { data: MatchChampionPick | null; match: ScheduleMatch; side: { blue: { teamName: string }; red: { teamName: string } } }) {
  const t = useTranslations('matchDetail');
  if (locked) return <Notice>{t('lockedPick')}</Notice>;
  if (data === null) return <Notice>{loading ? t('loading') : t('pickLoadFailed')}</Notice>;
  const wards = (t: ChampionTeam): [number, number] => [
    t.picks.reduce((s, p) => s + p.wardsPlaced, 0),
    t.picks.reduce((s, p) => s + p.wardsDestroyed, 0),
  ];
  const [bw, bk] = wards(data.blueTeam);
  const [rw, rk] = wards(data.redTeam);
  const b = data.blueTeam.summary;
  const r = data.redTeam.summary;
  return (
    <div className="md-panel">
      <SectionHeader label="Champion Pick" />
      <PickBoard data={data} blueName={side.blue.teamName} redName={side.red.teamName} />
      <SectionHeader label="Player Stats" />
      <TeamBlock team={data.blueTeam} name={side.blue.teamName} />
      <TeamBlock team={data.redTeam} name={side.red.teamName} />
      <SectionHeader label="Team Summary" />
      <Bar label={t('kill')} blue={b.kills} red={r.kills} />
      <Bar label={t('gold')} blue={b.totalGoldEarned} red={r.totalGoldEarned} fmt={formatGold} />
      <Bar label={t('wardsPlaced')} blue={bw} red={rw} />
      <Bar label={t('wardsDestroyed')} blue={bk} red={rk} />
      <SectionHeader label="Objectives" />
      <div className="md-objrow"><Objectives o={data.objectives.blueTeam} /><Objectives o={data.objectives.redTeam} /></div>
    </div>
  );
}

const OBJ_KEYS = new Set(['dragon', 'baron', 'tower', 'inhibitor', 'nexus']);

/** 라이브 이벤트 탭 — 최신순 킬·오브젝트. */
export function EventsPanel({ data, locked, loading }: Common & { data: MatchLiveEvents | null }) {
  const t = useTranslations('matchDetail');
  if (locked) return <Notice>{t('lockedEvents')}</Notice>;
  if (data === null) return <Notice>{loading ? t('loading') : t('eventsLoadFailed')}</Notice>;
  if (data.events.length === 0) return <Notice>{t('noEvents')}</Notice>;
  return (
    <ul className="md-events">
      {data.events.map((e, i) => (
        <li key={i} className={`md-ev md-ev--${(e.teamSide ?? e.killer?.teamSide ?? '').toLowerCase()}`}>
          <time>{e.gameTime}</time>
          {e.type === 'kill' ? (
            <span>
              <strong>{e.killer?.playerName}</strong>({e.killer?.championName}) → {e.victim?.playerName}({e.victim?.championName})
              {e.teamKillCount !== null ? <small> · {t('teamKills', { count: e.teamKillCount })}</small> : null}
            </span>
          ) : (
            <span>
              {e.teamName} · {e.type === 'dragon' && e.subType ? t('subDragon', { sub: e.subType }) : OBJ_KEYS.has(e.type) ? t(e.type as 'dragon') : e.subType ?? ''}
              {e.count !== null ? <small> · {e.count}</small> : null}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 선수 평점 탭 — 선수를 누르면 평점 상세(`/rating/...`)로 간다. */
export function RatingPanel({ data, gameId, locked, loading }: Common & { data: GameRatings | null; gameId: string }) {
  const t = useTranslations('matchDetail');
  if (locked) return <Notice>{t('lockedRating')}</Notice>;
  if (data === null) return <Notice>{loading ? t('loading') : t('ratingLoadFailed')}</Notice>;
  return (
    <div className="md-panel">
      {data.teams.map((tm) => (
        <p key={tm.teamSide} className="md-rteam">{tm.teamName} · {t('teamAverage', { avg: tm.averageRating.toFixed(1), count: tm.ratingCount })}</p>
      ))}
      <ul className="md-ratings">
        {data.players.map((p) => (
          <li key={p.participantId}>
            <WebLink className="md-rating" href={`/rating/${encodeURIComponent(gameId)}/${p.participantId}`}>
              {p.playerImageUrl ? <img src={p.playerImageUrl} alt="" loading="lazy" /> : <span />}
              <span className="md-rating__who"><strong>{p.playerName}</strong><small>{p.championName}</small></span>
              <span className="md-rating__avg">★ {p.averageRating.toFixed(1)}<small>{p.myRating > 0 ? t('myRating', { rating: p.myRating }) : t('raters', { count: p.ratingCount })}</small></span>
            </WebLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
