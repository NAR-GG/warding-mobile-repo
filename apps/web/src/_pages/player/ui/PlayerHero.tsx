import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { PlayerDetail } from 'warding-api';

import { resolveImageUrl } from '@/shared/lib';
import { FadeImg } from 'warding-ui';

import { formatCount } from '../lib/format';

/**
 * 선수 히어로 — 컷아웃 사진을 크게, 팀 로고는 워터마크로 깐다. 메타 줄은 "구독자 N · 이번 주 응원 N".
 *
 * **하트·응원 버튼을 두지 않는다**(spec 결정 2026-11-28 — 버튼 때문에 상단이 지저분해진다). 응원은
 * 솔랭 중 카드와 응원 탭에서 한다. 이름은 페이지의 제목(`h1`)이라 헤더 제목은 비워 둔다.
 * 실명은 응답에 없어(`GET /api/mobile/players/{id}` 에 필드가 없다) 그리지 않는다.
 */
export function PlayerHero({
  detail,
  host,
  weeklyCheer,
  action,
}: {
  detail: PlayerDetail;
  host: string;
  /** 이번 주 응원 수 — `GET .../cheers` 의 `weekTotal`(응원 탭과 같은 값). 못 받았으면 null 이라 그 칸을 그리지 않는다. */
  weeklyCheer: number | null;
  /** 오른쪽 위 버튼(구독 벨). */
  action?: ReactNode;
}) {
  const t = useTranslations('player');
  const photo = resolveImageUrl(detail.playerImageUrl, host);
  const logo = resolveImageUrl(detail.teamImageUrl, host);
  const role = detail.role === '' ? null : detail.role.toUpperCase();
  const team = [detail.teamCode, role].filter((x) => x !== null && x !== '').join(' · ');

  return (
    <section className="pl-hero2">
      {logo !== null && logo !== '' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pl-hero2__wm" src={logo} alt="" />
      ) : null}
      {photo !== null && photo !== '' ? <FadeImg className="pl-hero2__photo" src={photo} alt="" /> : null}
      {action ? <div className="pl-hero2__action">{action}</div> : null}
      <div className="pl-hero2__info">
        <div className="pl-hero2__team">
          {logo !== null && logo !== '' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" />
          ) : null}
          {team}
        </div>
        <h1 className="pl-hero2__name">{detail.playerName}</h1>
        <p className="pl-hero2__meta">
          {t('statSubscribers')} {formatCount(detail.stats.subscriberCount)}
          {weeklyCheer === null ? null : (
            <>
              <i aria-hidden="true" />
              {t('weeklyCheer')} <b data-testid="weekly-cheer">{formatCount(weeklyCheer)}</b>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
