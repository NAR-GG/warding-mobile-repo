import type { ChampionPick } from 'warding-api';

import { championImage } from '../lib/assets';
import { formatGold } from '../lib/derive';

/**
 * Player Stats — 네이티브 `MatchDetailPlayerStatsSection`. 팀마다 머리줄(배지·팀 코드·승패·팀 K/D/A·골드)
 * 아래에 선수 5행(챔피언 아이콘+레벨, 룬 2칸, 이름·CS·골드, K/D/A·킬관여·딜비중, 아이템 4×2)을 둔다.
 */
export function PlayerStats({
  blueCode,
  redCode,
  blueWon,
  blue,
  red,
  version,
  onSelect,
}: {
  blueCode: string;
  redCode: string;
  /** null 이면 진행 중(승·패 생략). */
  blueWon: boolean | null;
  blue: ChampionPick[];
  red: ChampionPick[];
  version: string;
  onSelect: (blueSide: boolean, index: number) => void;
}) {
  return (
    <div className="mds">
      <TeamBlock side="BLUE" code={blueCode} won={blueWon} picks={blue} version={version} onSelect={(i) => onSelect(true, i)} />
      <TeamBlock side="RED" code={redCode} won={blueWon === null ? null : !blueWon} picks={red} version={version} onSelect={(i) => onSelect(false, i)} />
    </div>
  );
}

function Triple({ a, b, c, slots = false }: { a: number; b: number; c: number; slots?: boolean }) {
  if (slots) {
    return (
      <span className="mds-triple mds-triple--slots">
        <i>{a}</i>
        <u>/</u>
        <i className="mds-death">{b}</i>
        <u>/</u>
        <i>{c}</i>
      </span>
    );
  }
  return (
    <span className="mds-triple">
      {a} / <span className="mds-death">{b}</span> / {c}
    </span>
  );
}

function Slot({ url, round }: { url: string | null | undefined; round?: boolean }) {
  return <span className={`mds-slot${round ? ' mds-slot--round' : ''}`}>{url ? <img src={url} alt="" loading="lazy" /> : null}</span>;
}

function TeamBlock({
  side,
  code,
  won,
  picks,
  version,
  onSelect,
}: {
  side: 'BLUE' | 'RED';
  code: string;
  won: boolean | null;
  picks: ChampionPick[];
  version: string;
  onSelect: (index: number) => void;
}) {
  const k = picks.reduce((s, p) => s + p.kills, 0);
  const d = picks.reduce((s, p) => s + p.deaths, 0);
  const a = picks.reduce((s, p) => s + p.assists, 0);
  const gold = picks.reduce((s, p) => s + p.totalGoldEarned, 0);
  return (
    <div className="mds-team">
      <div className="mds-head">
        <span className={`md-team__side ${side === 'BLUE' ? 'md-team__side--blue' : 'md-team__side--red'}`}>{side}</span>
        <strong>{code}</strong>
        {won === null ? null : <strong className={won ? 'mds-win' : 'mds-lose'}>{won ? '승' : '패'}</strong>}
        <span className="mds-fill" />
        <span className="mds-total">
          <Triple a={k} b={d} c={a} />
          <i aria-hidden="true">•</i>
          <span>{formatGold(gold)}</span>
        </span>
      </div>
      {picks.map((p, i) => {
        const core = p.coreItemImageUrls;
        return (
          <button key={i} type="button" className="mds-row" onClick={() => onSelect(i)}>
            <span className="mds-champ">
              <span className="mds-champ__img">
                {(() => {
                  const u = championImage(p.championIconUrl, p.championName, version);
                  return u ? <img src={u} alt={p.championName} loading="lazy" /> : null;
                })()}
              </span>
              <span className="mds-champ__lv">{p.level}</span>
            </span>
            <span className="mds-runes">
              <Slot url={p.keystoneIconUrl} />
              <Slot url={p.subStyleIconUrl} />
            </span>
            <span className="mds-who">
              <strong>{p.playerName}</strong>
              <span>
                CS {p.creepScore} • {formatGold(p.totalGoldEarned)}
              </span>
            </span>
            <span className="mds-fill" />
            <span className="mds-kda">
              <Triple a={p.kills} b={p.deaths} c={p.assists} slots />
              <span>킬관여 {Math.round(p.killParticipation * 100)}%</span>
              <span className="mds-dim">딜비중 {Math.round(p.championDamageShare * 100)}%</span>
            </span>
            <span className="mds-items">
              <Slot url={core[0]} />
              <Slot url={core[1]} />
              <Slot url={core[2]} />
              <Slot url={p.trinketItemImageUrl} />
              <Slot url={core[3]} />
              <Slot url={core[4]} />
              <Slot url={core[5]} />
              <Slot url={p.questItemImageUrl} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
