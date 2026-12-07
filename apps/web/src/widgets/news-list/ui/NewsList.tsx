import { useTranslations } from 'next-intl';
import type { NewsArticle } from 'warding-api';

/** 분 단위 경과 → 분/시간/일(`home.ago.*`) — 홈 `minutesAgo` 와 같은 경계(Dart `homeMinutesAgo`·`homeHoursAgo`·`homeDaysAgo`). */
function ago(minutes: number): { unit: 'minutes' | 'hours' | 'days'; n: number } {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return { unit: 'minutes', n: m };
  if (m < 60 * 24) return { unit: 'hours', n: Math.floor(m / 60) };
  return { unit: 'days', n: Math.floor(m / (60 * 24)) };
}

/**
 * 뉴스 목록 카드 — Flutter `home_content_section.dart` 의 뉴스 줄(썸네일 62×47 · 제목 2줄 · 언론사 · 경과). 홈 콘텐츠
 * 섹션과 선수 페이지 피드 탭이 함께 쓴다.
 *
 * 카드(`hm-box`)가 **자기 좌우 20 마진**을 가진다 — 선수 페이지 본문(`.pl-body`) 안에 넣을 때는 `.pl-bleed` 로 감싼다.
 * 기사 링크는 외부 브라우저로 연다(네이티브 `launchUrl(externalApplication)`).
 */
export function NewsList({ articles, now }: { articles: NewsArticle[]; now: Date }) {
  const t = useTranslations('home.ago');
  return (
    <ul className="hm-box hm-box--flush">
      {articles.map((a, i) => {
        const minutes = a.createdAt === null ? 0 : (now.getTime() - a.createdAt.getTime()) / 60_000;
        const { unit, n } = ago(minutes);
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
                {a.office} · {t(unit, { n })}
              </span>
            </span>
          </>
        );
        return (
          <li key={a.postUrl ?? i}>
            {a.postUrl ? (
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
