import { useRef, useState } from 'react';
import type { ChampionPick, ItemEntry, PlayerRunes, RuneEntry, RuneStyle } from 'warding-api';

import { championImage, laneAsset } from '../lib/assets';
import { formatGold } from '../lib/derive';

import { GuideLayer, openGuide, type Guide } from './BuildGuide';

type OnGuide = (g: Guide | null) => void;

type Props = {
  blue: ChampionPick[];
  red: ChampionPick[];
  blueCode: string;
  redCode: string;
  blueSide: boolean;
  index: number;
  version: string;
  onSelect: (blueSide: boolean, index: number) => void;
};

function Lane({ position, on }: { position: string; on: boolean }) {
  const src = laneAsset(position);
  return src ? <img className={`mdb-lane__img${on ? ' is-on' : ''}`} src={src} alt="" /> : <span className="mdb-lane__img" />;
}

function PositionColumn({
  side,
  code,
  picks,
  selected,
  onSelect,
}: {
  side: 'BLUE' | 'RED';
  code: string;
  picks: ChampionPick[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  const end = side === 'RED';
  const badge = <span className={`md-team__side ${end ? 'md-team__side--red' : 'md-team__side--blue'}`}>{side}</span>;
  return (
    <div className={`mdb-col${end ? ' mdb-col--end' : ''}`}>
      <div className="mdb-col__head">
        {end ? <><strong>{code}</strong>{badge}</> : <>{badge}<strong>{code}</strong></>}
      </div>
      <div className="mdb-lanes">
        {picks.slice(0, 5).map((p, i) => (
          <button key={i} type="button" className="mdb-lane" onClick={() => onSelect(i)} aria-label={p.position}>
            <Lane position={p.position} on={selected === i} />
          </button>
        ))}
      </div>
    </div>
  );
}

function ItemSlot({ entry, onGuide }: { entry: ItemEntry | null; onGuide: OnGuide }) {
  return (
    <span
      className="mdb-item"
      onPointerDown={(e) => {
        if (entry) onGuide(openGuide(e, entry.name, entry.description, true));
      }}
    >
      {entry?.iconUrl ? <img src={entry.iconUrl} alt={entry.name} loading="lazy" /> : null}
    </span>
  );
}

function itemSlots(p: ChampionPick): (ItemEntry | null)[] {
  const items = p.items;
  const six = [0, 1, 2, 3, 4, 5];
  if (items !== null) {
    const core: (ItemEntry | null)[] = six.map((i) => items.core[i] ?? null);
    return [...core, items.questItem, items.trinket];
  }
  const fromUrl = (u: string | null | undefined): ItemEntry | null => (u ? { name: '', iconUrl: u, description: null } : null);
  const core: (ItemEntry | null)[] = six.map((i) => fromUrl(p.coreItemImageUrls[i]));
  return [...core, fromUrl(p.questItemImageUrl), fromUrl(p.trinketItemImageUrl)];
}

function RuneRow({ entry, large, onGuide }: { entry: RuneEntry; large: boolean; onGuide: OnGuide }) {
  return (
    <span className="mdb-rune" onPointerDown={(e) => onGuide(openGuide(e, entry.name, entry.description, false))}>
      <span className={`mdb-rune__ico${large ? ' is-large' : ''}`}>{entry.iconUrl ? <img src={entry.iconUrl} alt="" loading="lazy" /> : null}</span>
      <span className="mdb-rune__name">{entry.name}</span>
    </span>
  );
}

function RuneTree({ style, primary, onGuide }: { style: RuneStyle; primary: boolean; onGuide: OnGuide }) {
  return (
    <div className="mdb-tree">
      <div className="mdb-tree__head">
        <span className="mdb-tree__ico">{style.styleIconUrl ? <img src={style.styleIconUrl} alt="" loading="lazy" /> : null}</span>
        <strong>{style.styleName}</strong>
      </div>
      <div className="mdb-tree__list">
        {style.runes.map((r, i) => <RuneRow key={i} entry={r} large={primary && i === 0} onGuide={onGuide} />)}
      </div>
    </div>
  );
}

function Runes({ runes, onGuide }: { runes: PlayerRunes; onGuide: OnGuide }) {
  return (
    <>
      <p className="mdb-label">runes</p>
      <div className="mdb-runes">
        <RuneTree style={runes.primary} primary onGuide={onGuide} />
        <RuneTree style={runes.sub} primary={false} onGuide={onGuide} />
      </div>
      {runes.shards.length > 0 ? (
        <div className="mdb-shards">
          {runes.shards.map((s, i) => (
            <span key={i} className="mdb-shard">
              <span className="mdb-shard__ico">{s.iconUrl ? <img src={s.iconUrl} alt="" loading="lazy" /> : null}</span>
              {s.label ? `${s.name} ${s.label}` : s.name}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="mdb-stat">
      <em>{label}</em>
      <strong>{children}</strong>
    </span>
  );
}

function BuildCard({ p, version, onGuide }: { p: ChampionPick; version: string; onGuide: OnGuide }) {
  const icon = championImage(p.championIconUrl, p.championName, version);
  const lane = laneAsset(p.position);
  const runes = p.runes;
  return (
    <div className="mdb-card">
      <div className="mdb-card__top">
        <span className="mdb-card__img">{icon ? <img src={icon} alt={p.championName} loading="lazy" /> : null}</span>
        <span className="mdb-card__who">
          <span className="mdb-card__lv">Lv.{p.level}</span>
          <span className="mdb-card__name">
            {lane ? <img src={lane} alt="" /> : null}
            <strong>{p.playerName}</strong>
          </span>
        </span>
      </div>
      <div className="mdb-stats">
        <Stat label="KDA">
          {p.kills}/<span className="mds-death">{p.deaths}</span>/{p.assists}
        </Stat>
        <i />
        <Stat label="CS">{p.creepScore}</Stat>
        <i />
        <Stat label="GOLD">{formatGold(p.totalGoldEarned)}</Stat>
        <i />
        <Stat label="킬관여">{Math.round(p.killParticipation * 100)}%</Stat>
        <i />
        <Stat label="딜비중">{Math.round(p.championDamageShare * 100)}%</Stat>
      </div>
      <p className="mdb-label">Item</p>
      <div className="mdb-items">{itemSlots(p).map((e, i) => <ItemSlot key={i} entry={e} onGuide={onGuide} />)}</div>
      {runes !== null ? <Runes runes={runes} onGuide={onGuide} /> : null}
    </div>
  );
}

/** Player Builds — 네이티브 `MatchDetailPlayerBuildSection`. 라인 아이콘으로 고르고(좌우 스와이프도 된다) 점으로 위치를 보인다. */
export function PlayerBuilds({ blue, red, blueCode, redCode, blueSide, index, version, onSelect }: Props) {
  const pages = [...blue.slice(0, 5).map((p) => ({ p, blue: true })), ...red.slice(0, 5).map((p) => ({ p, blue: false }))];
  const cur = Math.min((blueSide ? 0 : blue.slice(0, 5).length) + index, Math.max(pages.length - 1, 0));
  const startX = useRef<number | null>(null);
  const [guide, setGuide] = useState<Guide | null>(null);

  const go = (page: number) => {
    const target = pages[page];
    if (!target) return;
    setGuide(null);
    const i = target.blue ? page : page - blue.slice(0, 5).length;
    onSelect(target.blue, i);
  };

  return (
    <div className="mdb">
      <GuideLayer guide={guide} onClose={() => setGuide(null)} />
      <div className="mdb-sides">
        <PositionColumn side="BLUE" code={blueCode} picks={blue} selected={blueSide ? index : -1} onSelect={(i) => onSelect(true, i)} />
        <PositionColumn side="RED" code={redCode} picks={red} selected={!blueSide ? index : -1} onSelect={(i) => onSelect(false, i)} />
      </div>
      {pages.length > 0 ? (
        <div
          className="mdb-box"
          data-no-tab-swipe=""
          onTouchStart={(e) => { startX.current = e.touches[0]?.clientX ?? null; }}
          onTouchEnd={(e) => {
            const x0 = startX.current;
            startX.current = null;
            const x1 = e.changedTouches[0]?.clientX;
            if (x0 === null || x1 === undefined || Math.abs(x1 - x0) < 40) return;
            go(cur + (x1 < x0 ? 1 : -1));
          }}
        >
          <BuildCard p={pages[cur]!.p} version={version} onGuide={setGuide} />
          {pages.length > 1 ? (
            <div className="mdb-dots" aria-hidden="true">
              {pages.map((_, i) => <i key={i} className={i === cur ? 'is-on' : ''} />)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
