import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Badge, Card } from 'warding-ui';

import type { ScheduleEvent } from '../../lib/schedule/types';
import { TeamLogo } from '../parts';

function LinkIcon() {
  return (
    <svg className="ps-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg className="ps-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

/** 일정 한 건(목업 ④ `.ev`). 공식은 브랜드 칩, 팬 제보는 회색 칩, 내 제보는 점선 테두리. */
export function EventCard({ event: e }: { event: ScheduleEvent }) {
  const t = useTranslations('playerSchedule');
  const pending = e.status === 'pending';
  const meta: { icon: ReactNode; text: string }[] = [];
  if (e.place !== null) meta.push({ icon: <PinIcon />, text: e.place });
  if (e.link !== null) meta.push({ icon: <LinkIcon />, text: e.link.replace(/^https?:\/\//, '').replace(/\/$/, '') });
  const reporter = e.reporter !== null ? t('reporter', { name: e.reporter }) : null;

  return (
    <Card as="li" dashed={pending} className="ps-ev">
      <div className="ps-ev__time">
        {e.time ?? '—'}
        {e.endTime !== null ? <small>~{e.endTime}</small> : null}
      </div>
      <div className="ps-ev__body">
        <div className="ps-ev__tags">
          {pending ? (
            <Badge>{t('pending')}</Badge>
          ) : e.origin === 'official' ? (
            <span className="ps-tag ps-tag--official">{t('official')}</span>
          ) : (
            <Badge>{t(e.origin)}</Badge>
          )}
          <span className="ps-cat">{t(e.category)}</span>
        </div>
        {e.versus !== null ? (
          <div className="ps-ev__vs">
            <TeamLogo code={e.versus.home.code} url={e.versus.home.logoUrl} size={22} />
            <span>{t('vs', { home: e.versus.home.code, away: e.versus.away.code })}</span>
            <TeamLogo code={e.versus.away.code} url={e.versus.away.logoUrl} size={22} />
          </div>
        ) : (
          <p className="ps-ev__title">{e.title}</p>
        )}
        {e.subtitle !== null && e.subtitle !== '' ? <small className="ps-ev__sub">{e.subtitle}</small> : null}
        {meta.length > 0 || reporter !== null ? (
          <small className="ps-ev__sub">
            {meta.map((m) => (
              <span key={m.text} className="ps-ev__meta">
                {m.icon}
                {m.text}
              </span>
            ))}
            {reporter !== null ? <span>{reporter}</span> : null}
          </small>
        ) : null}
      </div>
    </Card>
  );
}
