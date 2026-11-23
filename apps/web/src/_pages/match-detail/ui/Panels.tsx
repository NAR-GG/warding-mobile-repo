import type { ChampionPick, ChampionTeam, GameRatings, MatchChampionPick, MatchLiveEvents, ScheduleMatch, TeamObjectives } from 'warding-api';

import { WebLink } from '@/shared/ui';

import { dragonAsset, formatGold } from '../lib/derive';

type Common = { locked: boolean; loading: boolean };

function Notice({ children }: { children: string }) {
  return <p className="md-empty">{children}</p>;
}

const POS: Record<string, string> = { top: 'TOP', jungle: 'JUG', mid: 'MID', bot: 'ADC', support: 'SUP' };

function PickRow({ p }: { p: ChampionPick }) {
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
        <small>KP {Math.round(p.killParticipation * 100)}% · 딜 {Math.round(p.championDamageShare * 100)}%</small>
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
      <ul className="md-bans" aria-label="밴">
        {team.bans.map((b, i) => (b.championImageUrl ? <li key={i}><img src={b.championImageUrl} alt={b.championName} loading="lazy" /></li> : <li key={i} />))}
      </ul>
      <ul className="md-picks">{team.picks.map((p, i) => <PickRow key={i} p={p} />)}</ul>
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
  return (
    <span className="md-obj">
      <span>{o.dragonTypes.map((t, i) => <img key={i} src={dragonAsset(t)} alt="" />)}</span>
      <span><img src="/images/objectives/baron.png" alt="바론" />{o.barons}</span>
      <span><img src="/images/objectives/turret.png" alt="타워" />{o.towers}</span>
      <span><img src="/images/objectives/inhibitor.png" alt="억제기" />{o.inhibitors}</span>
    </span>
  );
}

/** 챔피언 픽 탭 — 밴·픽·오브젝트·팀 요약. 룬·아이템 상세 빌드는 아직 옮기지 않았다. */
export function PickPanel({ data, locked, loading, side }: Common & { data: MatchChampionPick | null; match: ScheduleMatch; side: { blue: { teamName: string }; red: { teamName: string } } }) {
  if (locked) return <Notice>경기가 시작되면 챔피언 픽을 볼 수 있어요</Notice>;
  if (data === null) return <Notice>{loading ? '불러오는 중…' : '챔피언 픽 정보를 불러오지 못했어요'}</Notice>;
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
      <TeamBlock team={data.blueTeam} name={side.blue.teamName} />
      <div className="md-objrow"><Objectives o={data.objectives.blueTeam} /><Objectives o={data.objectives.redTeam} /></div>
      <TeamBlock team={data.redTeam} name={side.red.teamName} />
      <h3 className="md-h">팀 요약</h3>
      <Bar label="킬" blue={b.kills} red={r.kills} />
      <Bar label="골드" blue={b.totalGoldEarned} red={r.totalGoldEarned} fmt={formatGold} />
      <Bar label="와드 설치" blue={bw} red={rw} />
      <Bar label="와드 파괴" blue={bk} red={rk} />
    </div>
  );
}

const OBJ_LABEL: Record<string, string> = { dragon: '드래곤', baron: '바론', tower: '타워', inhibitor: '억제기', nexus: '넥서스' };

/** 라이브 이벤트 탭 — 최신순 킬·오브젝트. */
export function EventsPanel({ data, locked, loading }: Common & { data: MatchLiveEvents | null }) {
  if (locked) return <Notice>경기가 시작되면 라이브 이벤트를 볼 수 있어요</Notice>;
  if (data === null) return <Notice>{loading ? '불러오는 중…' : '라이브 이벤트를 불러오지 못했어요'}</Notice>;
  if (data.events.length === 0) return <Notice>아직 이벤트가 없어요</Notice>;
  return (
    <ul className="md-events">
      {data.events.map((e, i) => (
        <li key={i} className={`md-ev md-ev--${(e.teamSide ?? e.killer?.teamSide ?? '').toLowerCase()}`}>
          <time>{e.gameTime}</time>
          {e.type === 'kill' ? (
            <span>
              <strong>{e.killer?.playerName}</strong>({e.killer?.championName}) → {e.victim?.playerName}({e.victim?.championName})
              {e.teamKillCount !== null ? <small> · 팀 {e.teamKillCount}킬</small> : null}
            </span>
          ) : (
            <span>
              {e.teamName} · {e.type === 'dragon' && e.subType ? `${e.subType} 드래곤` : OBJ_LABEL[e.type] ?? e.subType ?? ''}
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
  if (locked) return <Notice>경기가 끝나면 선수 평점을 남길 수 있어요</Notice>;
  if (data === null) return <Notice>{loading ? '불러오는 중…' : '선수 평점을 불러오지 못했어요'}</Notice>;
  return (
    <div className="md-panel">
      {data.teams.map((t) => (
        <p key={t.teamSide} className="md-rteam">{t.teamName} · 평균 {t.averageRating.toFixed(1)} ({t.ratingCount})</p>
      ))}
      <ul className="md-ratings">
        {data.players.map((p) => (
          <li key={p.participantId}>
            <WebLink className="md-rating" href={`/rating/${encodeURIComponent(gameId)}/${p.participantId}`}>
              {p.playerImageUrl ? <img src={p.playerImageUrl} alt="" loading="lazy" /> : <span />}
              <span className="md-rating__who"><strong>{p.playerName}</strong><small>{p.championName}</small></span>
              <span className="md-rating__avg">★ {p.averageRating.toFixed(1)}<small>{p.myRating > 0 ? `내 평점 ${p.myRating}` : `${p.ratingCount}명`}</small></span>
            </WebLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
