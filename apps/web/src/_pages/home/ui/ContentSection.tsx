'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { shortsUrl, verticalThumbnailUrl, type NewsArticle, type ShortsVideo } from 'warding-api';

import { isInWebView, requestNavigate } from '@/shared/bridge';

import type { HomeShorts } from '../api/load';
import { minutesAgo } from '../lib/rules';
import { shortsFeedRoute } from '../lib/shortsRoute';

import { SectionHeader } from './parts';
import { TeamBadge } from './TeamBadge';
import { useAgo } from './useAgo';

type Tab = 'news' | 'shorts';

function NewsList({ articles, now }: { articles: NewsArticle[]; now: Date }) {
  const ago = useAgo();
  return (
    <ul className="hm-box hm-box--flush">
      {articles.map((a, i) => {
        const minutes = a.createdAt === null ? 0 : Math.max(0, (now.getTime() - a.createdAt.getTime()) / 60_000);
        const body = (
          <>
            <span className="hm-news__thumbbox">
              {a.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hm-news__thumb" src={a.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
              ) : null}
            </span>
            <span className="hm-row__main">
              <span className="hm-news__title">{a.title}</span>
              <span className="hm-news__meta">
                {a.office} · {ago(minutesAgo(minutes))}
              </span>
            </span>
          </>
        );
        return (
          <li key={a.postUrl ?? i}>
            {a.postUrl ? (
              // 외부 기사 — 네이티브는 `launchUrl(externalApplication)` 으로 브라우저를 연다.
              <a className="hm-row hm-row--top" href={a.postUrl} target="_blank" rel="noopener noreferrer">
                {body}
              </a>
            ) : (
              <div className="hm-row hm-row--top">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ShortsCard({ v, onOpen }: { v: ShortsVideo; onOpen: () => void }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const url = shortsUrl(v);
  // 세로 썸네일이 404 면 서버 썸네일로 폴백한다(Dart `_ShortsCard._fallbackThumbnail`).
  const [fallback, setFallback] = useState(false);
  const vertical = verticalThumbnailUrl(v);
  const src = !fallback && vertical !== null ? vertical : v.thumbnailUrl;
  const body = (
    <>
      <span className="hm-shorts__thumb">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" onError={() => setFallback(true)} />
        ) : null}
        <span className="hm-shorts__scrim" />
        <svg className="hm-shorts__play" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.5 6.4v11.2c0 .8.9 1.3 1.6.8l8.4-5.6c.6-.4.6-1.2 0-1.6L10.1 5.6c-.7-.5-1.6 0-1.6.8z" fill="currentColor" />
        </svg>
        {v.teamCode !== '' ? (
          <span className="hm-shorts__team">
            <TeamBadge code={v.teamCode} size={22} />
          </span>
        ) : null}
        <span className="hm-shorts__views">{t('viewCount', { count: v.viewCount.toLocaleString(locale) })}</span>
      </span>
      <span className="hm-shorts__title">{v.title}</span>
    </>
  );
  // 앱 안이면 전체화면 세로 피드, 브라우저에서는 유튜브 주소(개발·폴백).
  return isInWebView() ? (
    <button type="button" className="hm-shorts__card" onClick={onOpen}>
      {body}
    </button>
  ) : url ? (
    <a className="hm-shorts__card" href={url} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <div className="hm-shorts__card">{body}</div>
  );
}

/**
 * 콘텐츠(뉴스 / 쇼츠) — Flutter `home_content_section.dart`. 기본 탭은 뉴스이고, 뉴스가 비면 탭을
 * 숨기고 쇼츠가 실제 탭이 된다.
 *
 * **쇼츠 카드는 네이티브 전체화면 세로 피드로 간다.** 새 브리지 메시지 없이 기존 `navigate` 의
 * `route` 문자열에 목록·시작 위치를 실어 보낸다(`shortsFeedRoute` — 네이티브가
 * `initialVideos` 로 넘기던 것과 같다). 쇼츠 화면은 아직 네이티브다.
 */
export function ContentSection({
  news,
  shorts,
  now,
}: {
  news: NewsArticle[];
  shorts: HomeShorts;
  now: Date;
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
          {videos.length === 0 ? (
            <div className="hm-shorts__empty">
              <p>{team && shorts.teamCode === null ? t('shortsTeamUnset') : t('shortsEmpty')}</p>
              {team ? (
                <button type="button" className="hm-shorts__show" onClick={() => setTeam(false)}>
                  {t('shortsShowAll')}
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="hm-shorts">
              {videos.map((v, i) => (
                <li key={v.videoId}>
                  <ShortsCard
                    v={v}
                    onOpen={() =>
                      requestNavigate(
                        shortsFeedRoute({ videos, start: i, team, teamCode: shorts.teamCode }),
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
