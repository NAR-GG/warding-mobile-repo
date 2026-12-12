import { useTranslations } from 'next-intl';

import { resolveImageUrl } from '@/shared/lib';
import { WebLink } from '@/shared/web-link';

import type { StoryPlayer } from '../api/load';

/**
 * 상단 "내 선수" 줄 — 인스타 스토리처럼 구독한 선수를 가로로 늘어놓고, 누르면 그 선수 페이지로 간다.
 * 링은 지금 솔랭 중인 선수, 굵은 이름은 지금 보고 있는 선수다. 목록 맨 끝 "+ 관리" 는 구독 관리로 간다 —
 * 오른쪽에 고정하면 선수 칸이 하나 줄어서, 선수가 많으면 밀어서 닿게 했다(구독은 히어로 벨로도 된다).
 *
 * **서버 컴포넌트다** — 상호작용은 전부 `WebLink`(웹 안의 이동)라 이 줄 자체에는 클라이언트 상태가
 * 없다. 비로그인·구독 0명이면 선수 칸 없이 "+ 관리" 만 남는다.
 */
export function MyPlayersRow({
  players,
  currentId,
  host,
  tabRoot = false,
}: {
  players: StoryPlayer[];
  currentId: number;
  host: string;
  /** 하단 네비 "내 선수" 탭 안이다 — 칩은 히스토리를 쌓지 않고 같은 탭의 선수만 바꾼다. */
  tabRoot?: boolean;
}) {
  const t = useTranslations('player');
  return (
    <nav className={`pl-story${tabRoot ? ' pl-story--root' : ''}`} aria-label={t('myPlayers')}>
      <ul className="pl-story__list">
        {players.map((p) => {
          const photo = resolveImageUrl(p.playerImageUrl, host);
          const current = p.playerId === currentId;
          return (
            <li key={p.playerId}>
              <WebLink
                href={tabRoot ? `/my-player?id=${p.playerId}` : `/player/${p.playerId}`}
                replace={tabRoot}
                className={`pl-story__item${current ? ' pl-story__item--on' : ''}`}
                aria-label={p.live ? t('storyLiveAria', { name: p.playerName }) : p.playerName}
              >
                <span className={`pl-story__ring${p.live ? ' pl-story__ring--live' : ''}`}>
                  <span className="pl-story__face">
                    {photo !== null && photo !== '' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" loading="lazy" />
                    ) : (
                      p.playerName.slice(0, 1)
                    )}
                  </span>
                </span>
                <span className="pl-story__name">{p.playerName}</span>
              </WebLink>
            </li>
          );
        })}
        <li>
          <WebLink href="/subscription-settings" className="pl-story__item">
            <span className="pl-story__ring pl-story__ring--add">
              <span className="pl-story__face">+</span>
            </span>
            <span className="pl-story__name">{t('manage')}</span>
          </WebLink>
        </li>
      </ul>
    </nav>
  );
}
