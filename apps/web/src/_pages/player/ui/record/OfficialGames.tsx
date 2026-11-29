import { useTranslations } from 'next-intl';
import { Card } from 'warding-ui';

import { ChampionIcon, Kda, ResultRow, SectionTitle } from '../parts';
import type { OfficialSection } from '../../lib/record/recordSource';
import { gameKda, oneDecimal } from '../../lib/format';

/** 기록 탭 "경기" 칩 — 대회별 경기 목록(예시 데이터 — `lib/record/recordSource`). 값이 없으면 "-". */
export function OfficialGames({ sections }: { sections: OfficialSection[] }) {
  const t = useTranslations('player');
  if (sections.length === 0) return <p className="pl-empty">{t('recEmptyOfficial')}</p>;
  return (
    <>
      {sections.map((s) => {
        const wins = s.games.filter((g) => g.win).length;
        const sub = s.subtitle ?? t('recSummary', { games: s.games.length, wins, losses: s.games.length - wins });
        return (
          <section key={s.title}>
            <SectionTitle title={s.title} sub={sub} />
            <Card>
              {s.games.map((g, i) => (
                <ResultRow key={`${g.opponent}${g.note}`} win={g.win} first={i === 0}>
                  <ChampionIcon name={g.championName} url={null} size={34} />
                  <div className="pl-row__main">
                    <p className="pl-row__title pl-row__title--solo">vs {g.opponent}</p>
                    <p className="pl-row__sub">{g.note}</p>
                  </div>
                  <div className="pl-row__side">
                    <small>
                      <Kda k={g.kills} d={g.deaths} a={g.assists} />
                    </small>
                    <small className="pl-dim">KDA {oneDecimal(gameKda(g.kills, g.deaths, g.assists))}</small>
                  </div>
                  <strong className="pl-rec__rating">{g.rating === null ? '-' : oneDecimal(g.rating)}</strong>
                </ResultRow>
              ))}
            </Card>
          </section>
        );
      })}
    </>
  );
}
