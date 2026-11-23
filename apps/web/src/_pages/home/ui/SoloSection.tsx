import { WebLink } from '@/shared/ui';

import type { HomeSolo } from '../api/load';
import { QUIET_FACE_COUNT, minutesAgoLabel, soloCardState } from '../lib/rules';

import { LiveElapsed } from './LiveElapsed';
import { Chevron } from './parts';

const playerHref = (id: number | null): string | null => (id === null ? null : `/player/${id}`);

function Face({ url, name }: { url: string | null; name: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="hm-face" src={url} alt={name} loading="lazy" />
  ) : (
    <span className="hm-face" aria-hidden="true" />
  );
}

function SeeAll({ label, href }: { label: string; href: string }) {
  return (
    <WebLink className="hm-solo__all" href={href}>
      {label}
      <Chevron />
    </WebLink>
  );
}

/** 월즈 블록 — 진입 줄 하나. 월즈 솔랭 화면(`/my-players/worlds`)으로 간다. */
function WorldsEntry({ worlds }: { worlds: NonNullable<HomeSolo['worlds']> }) {
  return (
    <WebLink className="hm-worlds" href="/my-players/worlds">
      <span className="hm-worlds__title">월즈 솔랭</span>
      <span className="hm-worlds__sub">
        {worlds.liveCount > 0
          ? `${worlds.teamCount}팀 선수 ${worlds.liveCount}명 솔랭 중`
          : '지금 솔랭 중인 선수 없음'}
      </span>
      <Chevron />
    </WebLink>
  );
}

/**
 * 구독 선수 솔랭 카드 — Flutter `home_solo_rank_section.dart`. 상태 세 갈래
 * (구독 0명 / 조용함 / 진행·끝난 경기)는 `soloCardState` 가 가른다.
 *
 * **줄인 것(알려진 차이)**
 * - 응원 막대: 선수 페이지에 있다. 카드에서 바로 누르던 흐름은 한 번 더 들어가야 한다.
 * - 월즈 작은 카드·구독 벨 시트: 진입 줄 하나로 접었다. 월즈 솔랭 화면이 같은 기능을 가진다.
 * - 5초 폴링: `LiveElapsed` 주석 참고.
 * - 진행 중 카드가 여러 장이면 옆으로 스와이프(scroll-snap)하고 점 표시는 없다.
 */
export function SoloSection({ solo, now }: { solo: HomeSolo; now: Date }) {
  const total = solo.subscribed.length;
  const state = soloCardState(total, solo.live, solo.finished);

  if (state === 'noSubscription') {
    return (
      <section className="hm-solo">
        <div className="hm-solo__pad">
          <div className="hm-empty">
            <p className="hm-empty__msg">
              응원하는 선수를 구독하면
              <br />
              솔랭 소식이 여기 떠요
            </p>
            <WebLink className="hm-empty__btn" href="/subscription-settings">
              선수 구독하기
            </WebLink>
          </div>
        </div>
        {solo.worlds ? <WorldsEntry worlds={solo.worlds} /> : null}
      </section>
    );
  }

  const faces = solo.subscribed.slice(0, QUIET_FACE_COUNT);
  const quiet = (
    <div className="hm-solo__pad">
      <WebLink className="hm-quiet" href="/my-players">
        <span className="hm-quiet__faces">
          {faces.map((p) => (
            <Face key={p.playerId} url={p.playerImageUrl || null} name={p.playerName} />
          ))}
        </span>
        <span className="hm-quiet__title">지금 솔랭 중인 선수 없음</span>
        <span className="hm-quiet__sub">구독 {total}명</span>
        <Chevron />
      </WebLink>
    </div>
  );

  return (
    <section className="hm-solo">
      {solo.live.length > 0 ? (
        <ul className="hm-heroes">
          {solo.live.map((p) => {
            const href = playerHref(p.playerId);
            const body = (
              <>
                <Face url={p.playerImageUrl} name={p.name} />
                <span className="hm-hero__meta">
                  <span className="hm-hero__badge">
                    <span className="hm-hero__dot" />
                    솔로 랭크 · 진행 중
                  </span>
                  <span className="hm-hero__name">{p.name}</span>
                  <span className="hm-hero__team">{p.teamCode}</span>
                  {p.champion ? <span className="hm-hero__champ">{p.champion} 플레이 중</span> : null}
                </span>
                <span className="hm-hero__time">
                  <LiveElapsed startedAt={p.startedAt} snapshot={p.elapsedSeconds} initialNow={now} />
                </span>
              </>
            );
            return (
              <li key={p.name} className="hm-hero">
                {href ? (
                  <WebLink className="hm-hero__link" href={href}>
                    {body}
                  </WebLink>
                ) : (
                  <div className="hm-hero__link">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        quiet
      )}

      {solo.finished.length > 0 ? (
        <>
          <p className="hm-done__label">
            오늘 끝난 경기<span className="hm-done__sub">선수당 최신 1건</span>
          </p>
          <ul className="hm-done">
            {solo.finished.map((p) => {
              const href = playerHref(p.playerId);
              const body = (
                <>
                  <Face url={p.playerImageUrl} name={p.name} />
                  <span className="hm-chip__name">{p.name}</span>
                  <span className={`hm-chip__result${p.won ? ' hm-chip__result--win' : ''}`}>
                    {p.won ? '승' : '패'}
                  </span>
                  <span className="hm-chip__ago">{minutesAgoLabel(p.minutesAgo)}</span>
                </>
              );
              return (
                <li key={p.name}>
                  {href ? (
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
        <SeeAll label={`구독 ${total}명 전체`} href="/my-players" />
      </div>
      {solo.worlds ? <WorldsEntry worlds={solo.worlds} /> : null}
    </section>
  );
}
