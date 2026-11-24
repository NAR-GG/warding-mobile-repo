'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { LiveSoloPlayer } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { WebLink } from '@/shared/ui';
import { useCheers } from '@/widgets/solo-cheer';

import { refreshSoloAction } from '../api/actions';
import type { HomeSolo } from '../api/load';
import { QUIET_FACE_COUNT, minutesAgo, soloCardState } from '../lib/rules';

import { Chevron } from './parts';
import {
  CheerCard,
  Face,
  HeroCard,
  MiniCard,
  SubscribeBar,
  WorldsEntryRow,
  WorldsLabel,
  WorldsLine,
  playerHref,
} from './SoloCards';
import { useAgo } from './useAgo';

/** 폴링 주기(Dart `Timer.periodic(5s)`). */
const POLL_MS = 5000;
/** 연속 호출 최소 간격. 가시성 이벤트가 연달아 와도 서버 액션을 몰아 보내지 않는다. */
const MIN_GAP_MS = 1500;

function SeeAll({ label, href }: { label: string; href: string }) {
  return (
    <WebLink className="hm-solo__all" href={href}>
      {label}
      <Chevron />
    </WebLink>
  );
}

/** 옆으로 넘기는 카드 줄 + 점 표시(Dart `PageView(viewportFraction: 0.92)` + `HomeSoloSwipeDots`). */
function Swipe({ count, children }: { count: number; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    if (el === null || count < 2) return;
    setIndex(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / (el.scrollWidth / count)))));
  };
  return (
    <>
      <ul className="hm-sc__swipe" ref={ref} onScroll={onScroll}>
        {children}
      </ul>
      {count > 1 ? (
        <div className="hm-sc__dots" aria-hidden="true">
          {/* Dart `HomeSoloSwipeDots` — 점은 최대 5개, 넘치면 `+N`. 활성 점은 14 폭으로 늘어난다(150ms). */}
          {Array.from({ length: Math.min(count, 5) }, (_, i) => (
            <span key={i} className={`hm-sc__dotpg${i === Math.min(index, count - 1) ? ' hm-sc__dotpg--on' : ''}`} />
          ))}
          {count > 5 ? <span className="hm-sc__dotmore">+{count - 5}</span> : null}
        </div>
      ) : null}
    </>
  );
}

/**
 * 구독 선수 솔랭 카드 + 월즈 솔랭 — Flutter `home_solo_rank_section.dart`·`home_worlds_solo.dart`.
 * 상태 세 갈래(구독 0명 / 조용함 / 진행·끝난 경기)는 `soloCardState` 가 가른다.
 *
 * **상태를 쥔다.** 솔랭은 실시간이라 5초 폴링(`refreshSoloAction`)으로 다시 받고, 경과 시간은
 * 매초 기기 시계로 올린다. 폴링은 화면이 가려지는 동안 멈추고, 돌아오면 구독까지 포함해 즉시
 * 한 번 받는다(Dart `pausePolling`·`resumePolling`). 이전 요청이 끝나기 전에는 새 틱을 건너뛴다.
 * 홈이 서버에서 다시 그려져 `initial` 이 바뀌면 그 값으로 맞춘다(서브 화면에서 돌아온 경우).
 *
 * 응원은 카드에서 바로 누른다(`useCheers` — 묶어 보내고 화면을 떠날 때 flush).
 *
 * **월즈 구독**: 네이티브는 홈에서 시트를 띄우는데, 웹은 그 시트가 월즈 솔랭 화면에 있어서 구독
 * 버튼이 선수 페이지(`/player/:id`)로 간다 — 거기에 같은 구독 시트가 있다(알려진 차이).
 */
export function SoloSection({
  initial,
  initialNow,
  loggedIn,
}: {
  initial: HomeSolo;
  initialNow: Date;
  loggedIn: boolean;
}) {
  const t = useTranslations('home');
  const ago = useAgo();
  const [solo, setSolo] = useState(initial);
  const [now, setNow] = useState(initialNow);
  const cheers = useCheers({ loggedIn, onLogin: () => requestNavigate('login') });

  useEffect(() => {
    setSolo(initial);
    setNow(initialNow);
  }, [initial, initialNow]);

  // ── 5초 폴링 ────────────────────────────────────────────
  const inflight = useRef(false);
  const lastAt = useRef(0);
  const refresh = useCallback(async (withSubs: boolean) => {
    if (inflight.current) return;
    if (Date.now() - lastAt.current < MIN_GAP_MS) return;
    inflight.current = true;
    lastAt.current = Date.now();
    try {
      const next = await refreshSoloAction(withSubs);
      // 실패하면 마지막 값을 유지한다(Dart 와 같다).
      if (next !== null) {
        setSolo((prev) => ({ ...next, subscribed: withSubs ? next.subscribed : prev.subscribed }));
        setNow(new Date());
      }
    } catch {
      // 서버 액션이 던져도(배포 중·500) 마지막 값을 유지하고 다음 주기에 다시 한다.
    } finally {
      inflight.current = false;
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      timer ??= setInterval(() => void refresh(false), POLL_MS);
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refresh(true);
        start();
      } else {
        stop();
      }
    };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [refresh]);

  // ── 경과 시간(매초) ─────────────────────────────────────
  const anyLive = solo.live.length > 0 || (solo.worlds?.liveAll.length ?? 0) > 0;
  useEffect(() => {
    if (!anyLive) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [anyLive]);

  const total = solo.subscribed.length;
  const state = soloCardState(total, solo.live, solo.finished);
  const worlds = solo.worlds;

  // 월즈 선수 중 구독하지 않은 사람 — 구독 선수는 위 큰 카드에 이미 나온다.
  const subscribedNames = new Set(solo.subscribed.map((p) => p.playerName));
  const worldsLive: LiveSoloPlayer[] =
    worlds === null ? [] : worlds.liveAll.filter((p) => !subscribedNames.has(p.name));

  /** 큰 카드 한 장 + 응원 줄. */
  const liveCard = (p: LiveSoloPlayer) => {
    const href = playerHref(p.playerId);
    const hero = <HeroCard player={p} now={now} />;
    const c = p.playerId === null ? null : cheers.read(p.playerId, { total: p.cheerTotal, mine: p.cheerMine });
    const heroNode =
      href !== null ? (
        <WebLink className="hm-sc__link" href={href}>
          {hero}
        </WebLink>
      ) : (
        hero
      );
    return (
      <li key={p.name} className="hm-sc__item">
        {c !== null && p.playerId !== null ? (
          <CheerCard
            name={p.name}
            total={c.total}
            mine={c.mine}
            disabled={false}
            onTap={() => cheers.tap(p.playerId!, { total: p.cheerTotal, mine: p.cheerMine })}
          >
            {heroNode}
          </CheerCard>
        ) : (
          <div className="hm-sc__card">{heroNode}</div>
        )}
      </li>
    );
  };

  /** 월즈 큰 카드 한 장 + 구독 안내 줄(구독 0명일 때). */
  const worldsCard = (p: LiveSoloPlayer) => {
    const href = playerHref(p.playerId);
    const hero = <HeroCard player={p} now={now} showRegion />;
    return (
      <li key={p.name} className="hm-sc__item">
        <div className="hm-sc__card">
          {href !== null ? (
            <WebLink className="hm-sc__link" href={href}>
              {hero}
            </WebLink>
          ) : (
            hero
          )}
          <SubscribeBar player={p} />
        </div>
      </li>
    );
  };

  /** Dart `_worldsBelow` — 큰 카드·조용한 줄 아래에 붙는 월즈 블록. */
  const worldsBelow = () => {
    if (worlds === null) return null;
    if (solo.live.length > 0) {
      return (
        <div className="hm-sc__below">
          {worlds.liveAll.length > 0 ? (
            <WorldsEntryRow live={worlds.liveAll} teamCount={worlds.teamCount} />
          ) : (
            <WorldsLine last={worlds.lastFinished} />
          )}
        </div>
      );
    }
    if (worldsLive.length === 0) {
      return (
        <div className="hm-sc__below">
          <WorldsLine last={worlds.lastFinished} />
        </div>
      );
    }
    return (
      <>
        <div className="hm-sc__below hm-sc__below--label">
          <WorldsLabel count={worldsLive.length} seeAll />
        </div>
        <ul className="hm-sc__minis">
          {worldsLive.map((p) => (
            <MiniCard key={p.name} player={p} now={now} />
          ))}
        </ul>
      </>
    );
  };

  const quiet = (
    <div className="hm-solo__pad">
      <WebLink className="hm-quiet" href="/my-players">
        <span className="hm-quiet__faces">
          {solo.subscribed.slice(0, QUIET_FACE_COUNT).map((p) => (
            <Face key={p.playerId} url={p.playerImageUrl || null} name={p.playerName} />
          ))}
        </span>
        <span className="hm-quiet__title">{t('soloQuietTitle')}</span>
        <span className="hm-quiet__sub">{t('soloQuietSubscribed', { count: total })}</span>
        <Chevron />
      </WebLink>
    </div>
  );

  // ── 구독 0명 ────────────────────────────────────────────
  if (state === 'noSubscription') {
    // 월즈 선수가 솔랭 중이면 빈 카드 자리를 월즈 큰 카드가 채운다.
    if (worlds !== null && worldsLive.length > 0) {
      return (
        <section className="hm-solo">
          <div className="hm-sc__below hm-sc__below--first">
            <WorldsLabel count={worldsLive.length} seeAll={false} />
          </div>
          <Swipe count={worldsLive.length}>{worldsLive.map(worldsCard)}</Swipe>
          <div className="hm-solo__pad">
            <SeeAll label={t('worldsSeeAll')} href="/my-players/worlds" />
          </div>
        </section>
      );
    }
    return (
      <section className="hm-solo">
        <div className="hm-solo__pad">
          <div className="hm-empty">
            <p className="hm-empty__msg">
              {t('heroEmptyMessage')
                .split('\n')
                .map((line, i) => (
                  <span key={i}>
                    {i > 0 ? <br /> : null}
                    {line}
                  </span>
                ))}
            </p>
            <WebLink className="hm-empty__btn" href="/subscription-settings">
              {t('heroEmptyButton')}
            </WebLink>
          </div>
        </div>
        {worldsBelow()}
      </section>
    );
  }

  // ── 조용함(구독은 있는데 아무도 솔랭 중이 아님) ──────────
  if (state === 'noneActive') {
    return (
      <section className="hm-solo">
        {quiet}
        {worldsBelow()}
      </section>
    );
  }

  // ── 진행·끝난 경기 ──────────────────────────────────────
  return (
    <section className="hm-solo">
      {solo.live.length > 0 ? <Swipe count={solo.live.length}>{solo.live.map(liveCard)}</Swipe> : quiet}
      {solo.live.length === 0 ? worldsBelow() : null}

      {solo.finished.length > 0 ? (
        <>
          <p className="hm-done__label">
            {t('doneLabel')}
            <span className="hm-done__sub">{t('doneSub')}</span>
          </p>
          <ul className="hm-done">
            {solo.finished.map((p) => {
              const href = playerHref(p.playerId);
              const body = (
                <>
                  <Face url={p.playerImageUrl} name={p.name} />
                  <span className="hm-chip__name">{p.name}</span>
                  <span className={`hm-chip__result${p.won ? ' hm-chip__result--win' : ''}`}>
                    {p.won ? t('soloWin') : t('soloLoss')}
                  </span>
                  <span className="hm-chip__ago">{ago(minutesAgo(p.minutesAgo))}</span>
                </>
              );
              return (
                <li key={p.name}>
                  {href !== null ? (
                    <WebLink className="hm-chip" href={href}>
                      {body}
                    </WebLink>
                  ) : (
                    <div className="hm-chip">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <div className="hm-solo__pad">
        <SeeAll label={t('subscribedSeeAll', { count: total })} href="/my-players" />
      </div>
      {solo.live.length > 0 ? worldsBelow() : null}
    </section>
  );
}
