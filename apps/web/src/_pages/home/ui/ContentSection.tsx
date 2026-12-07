'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { NewsArticle, ShortsVideo } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';
import { NewsList } from '@/widgets/news-list';
import { ShortsRail } from '@/widgets/shorts-rail';

import type { HomeShorts } from '../api/load';
import { shortsFeedRoute } from '../lib/shortsRoute';

import { LoginLock } from './LoginLock';
import { SectionHeader } from './parts';
import { TeamBadge } from './TeamBadge';

type Tab = 'news' | 'shorts';

/**
 * 콘텐츠(뉴스 / 쇼츠) — Flutter `home_content_section.dart`. 기본 탭은 뉴스이고, 뉴스가 비면 탭을
 * 숨기고 쇼츠가 실제 탭이 된다.
 *
 * **쇼츠 카드는 네이티브 전체화면 세로 피드로 간다.** 새 브리지 메시지 없이 기존 `navigate` 의
 * `route` 문자열에 목록·시작 위치를 실어 보낸다(`shortsFeedRoute` — 네이티브가
 * `initialVideos` 로 넘기던 것과 같다). 쇼츠 화면은 아직 네이티브다.
 */
const badge = (v: ShortsVideo) => (v.teamCode !== '' ? <TeamBadge code={v.teamCode} size={22} /> : null);

export function ContentSection({
  news,
  shorts,
  now,
  loggedIn,
}: {
  news: NewsArticle[];
  shorts: HomeShorts;
  now: Date;
  loggedIn: boolean;
}) {
  const t = useTranslations('home');
  const hasNews = news.length > 0;
  const [tab, setTab] = useState<Tab>('news');
  const [team, setTeam] = useState(false);
  const active: Tab = hasNews ? tab : 'shorts';
  const videos = team ? shorts.team : shorts.all;

  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title={t('contentTitle')} subtitle={active === 'news' ? t('sortLatest') : null} />
      </div>
      <div className="hm-ctabs-gap" />
      {hasNews ? (
        <div className="hm-chiprow" role="tablist">
          {(['news', 'shorts'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active === k}
              className={`hm-chiptab${active === k ? ' hm-chiptab--on' : ''}`}
              onClick={() => setTab(k)}
            >
              {k === 'news' ? t('tabNews') : t('tabShorts')}
            </button>
          ))}
        </div>
      ) : null}

      {active === 'news' ? (
        <NewsList articles={news} now={now} />
      ) : (
        <>
          <div className="hm-ctabs">
            {([false, true] as const).map((isTeam) => (
              <button
                key={String(isTeam)}
                type="button"
                className={`hm-ctabs__tab${team === isTeam ? ' hm-ctabs__tab--on' : ''}`}
                onClick={() => setTeam(isTeam)}
              >
                {isTeam ? t('shortsTeam') : t('shortsAll')}
              </button>
            ))}
          </div>
          {team && !loggedIn ? (
            <LoginLock>
              <ShortsRail videos={shorts.all} onOpen={() => undefined} badge={badge} />
            </LoginLock>
          ) : videos.length === 0 ? (
            <div className="hm-shorts__empty">
              <p>{team && shorts.teamCode === null ? t('shortsTeamUnset') : t('shortsEmpty')}</p>
              {team ? (
                <button type="button" className="hm-shorts__show" onClick={() => setTeam(false)}>
                  {t('shortsShowAll')}
                </button>
              ) : null}
            </div>
          ) : (
            <ShortsRail
              videos={videos}
              onOpen={(i) =>
                requestNavigate(shortsFeedRoute({ videos, start: i, team, teamCode: shorts.teamCode }))
              }
              badge={badge}
            />
          )}
        </>
      )}
    </section>
  );
}
