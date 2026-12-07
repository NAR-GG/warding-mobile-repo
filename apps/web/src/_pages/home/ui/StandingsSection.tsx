import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import type { HomeStandings } from '../api/load';

import { SectionHeader } from './parts';
import { StandingsBody } from './StandingsBody';

/**
 * 순위표 — Flutter `home_standings_section.dart`. 칩은 링크(`?league=`)라 서버가 다시
 * 그린다 — 선택 상태가 URL 에 있어 새로고침·뒤로가기에도 유지된다. 표의 접힘·대진 전환은
 * 클라이언트 상태(`StandingsBody`).
 *
 * **칩의 "고를 수 있음" 판정이 네이티브보다 단순하다.** 네이티브는 리그마다 순위표를 한 번씩
 * 불러 `supported || 대진 있음` 으로 따지는데(10분 캐시), 웹은 서버 메타의 `standings == true`
 * 만 본다 — 칩 수만큼 호출하면 홈 SSR 이 느려진다. 메타는 true 인데 데이터가 비는 리그는
 * 눌렀을 때 "준비 중" 이 뜬다.
 *
 * "전체 경기" 는 네이티브처럼 경기 리스트 **탭**으로 간다(`tab`).
 */
export async function StandingsSection({ standings, year }: { standings: HomeStandings; year: number }) {
  const { chips, selected, result } = standings;
  if (chips.length === 0) return null;
  const t = await getTranslations('home');
  const scope = result?.scopeLabel ? result.scopeLabel : t('scopeLabel');

  return (
    <section className="hm-sec">
      <div className="hm-pad">
        <SectionHeader
          title={t('standingsTitle')}
          subtitle={`${year} · ${scope}`}
          trailing={t('seeAllMatches')}
          tab="matchList"
        />
      </div>
      <nav className="hm-chips" aria-label={t('leagueNav')}>
        {chips.map((c) =>
          c.selectable ? (
            <Link
              key={c.code}
              className={`hm-chip-tab${c.code === selected ? ' hm-chip-tab--on' : ''}`}
              href={`/home?league=${encodeURIComponent(c.code)}`}
              replace
              scroll={false}
            >
              {c.label}
            </Link>
          ) : (
            <span key={c.code} className="hm-chip-tab hm-chip-tab--off" aria-disabled="true">
              {c.label}
            </span>
          ),
        )}
      </nav>
      {/* 리그를 바꾸면 접힘·대진 전환 상태를 처음으로 되돌린다(Dart `_clearStandings`). */}
      <StandingsBody key={selected ?? ''} result={result} />
    </section>
  );
}
