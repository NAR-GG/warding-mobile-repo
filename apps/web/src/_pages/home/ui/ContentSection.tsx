'use client';

import { useState } from 'react';
import { shortsUrl, verticalThumbnailUrl, type NewsArticle, type ShortsVideo } from 'warding-api';

import { minutesAgoLabel } from '../lib/rules';

import type { HomeShorts } from '../api/load';

import { SectionHeader } from './parts';

type Tab = 'news' | 'shorts';

function NewsList({ articles, now }: { articles: NewsArticle[]; now: Date }) {
  return (
    <ul className="hm-box">
      {articles.map((a, i) => {
        const minutes = a.createdAt === null ? 0 : Math.max(0, (now.getTime() - a.createdAt.getTime()) / 60_000);
        const body = (
          <>
            <span className="hm-row__main">
              <span className="hm-news__title">{a.title}</span>
              <span className="hm-news__meta">
                {a.office} · {minutesAgoLabel(minutes)}
              </span>
            </span>
            {a.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="hm-news__thumb" src={a.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
            ) : null}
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

function ShortsCard({ v }: { v: ShortsVideo }) {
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
        <span className="hm-shorts__views">조회 {v.viewCount.toLocaleString('ko-KR')}</span>
      </span>
      <span className="hm-shorts__title">{v.title}</span>
    </>
  );
  return url ? (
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
 * **쇼츠 카드는 전체화면 세로 피드로 가지 않는다(TODO).** 네이티브는 `ShortsFeedScreen` 에 목록을
 * 넘겨 이어 보게 하는데, 웹에서 그 화면을 부르려면 목록을 실어 보내는 새 브리지 메시지가 필요하다.
 * 새 메시지를 만들지 않기로 해서 유튜브 주소를 새 창으로 연다 — 쇼츠 화면이 웹으로 오면 바꾼다.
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
  const hasNews = news.length > 0;
  const [tab, setTab] = useState<Tab>('news');
  const [team, setTeam] = useState(false);
  const active: Tab = hasNews ? tab : 'shorts';
  const videos = team ? shorts.team : shorts.all;

  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader title="콘텐츠" subtitle={active === 'news' ? '최신순' : null} />
      </div>
      {hasNews ? (
        <div className="hm-tabs" role="tablist">
          {(['news', 'shorts'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active === t}
              className={`hm-tabs__tab${active === t ? ' hm-tabs__tab--on' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'news' ? '뉴스' : '쇼츠'}
            </button>
          ))}
        </div>
      ) : null}

      {active === 'news' ? (
        <NewsList articles={news} now={now} />
      ) : (
        <>
          <div className="hm-tabs hm-tabs--sub">
            {([false, true] as const).map((isTeam) => (
              <button
                key={String(isTeam)}
                type="button"
                className={`hm-pill${team === isTeam ? ' hm-pill--on' : ''}`}
                onClick={() => setTeam(isTeam)}
              >
                {isTeam ? '응원 팀' : '전체'}
              </button>
            ))}
          </div>
          {videos.length === 0 ? (
            <div className="hm-shorts__empty">
              <p>
                {team && shorts.teamCode === null
                  ? '마이페이지에서 응원팀을 설정하면 내 팀 쇼츠를 볼 수 있어요'
                  : '조건에 맞는 쇼츠가 아직 없어요'}
              </p>
              {team ? (
                <button type="button" className="hm-pill" onClick={() => setTeam(false)}>
                  전체 보기
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="hm-shorts">
              {videos.map((v) => (
                <li key={v.videoId}>
                  <ShortsCard v={v} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
