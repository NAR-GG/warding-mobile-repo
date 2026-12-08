'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Sheet } from '@/shared/ui';

import type { WikiRevision } from '../../lib/wiki';
import { MoreChevron } from '../MoreChevron';
import { agoLabel } from './format';
import { FlagIcon } from './WikiIcons';

/**
 * ⑦ 수정 이력 시트 — 행을 누르면 바뀐 내용이 펼쳐지고, 행마다 "신고" 가 있다.
 *
 * 내 수정과 되돌려진(신고 확정) 수정에는 신고 버튼이 없다. 이미 신고한 행(서버 `reportedByMe` 포함)은 "신고함"
 * 으로 바뀌어 같은 수정을 두 번 신고하지 못한다. 펼친 본문은 처음 펼칠 때 `onExpand` 로 불러온다. 신고 사유는 공용 `ReportSheet` 가 받는다(부르는 쪽이 연다).
 */
export function HistorySheet({
  open,
  onClose,
  revisions,
  total,
  reported,
  onReport,
  onMore,
  onExpand,
}: {
  open: boolean;
  onClose: () => void;
  revisions: readonly WikiRevision[];
  total: number;
  reported: ReadonlySet<string>;
  onReport: (revisionId: string) => void;
  onMore: () => void;
  /** 처음 펼치는 행의 바뀐 문단을 불러온다 — 부르는 쪽이 이미 불러왔으면 무시한다. */
  onExpand: (revisionId: string) => void;
}) {
  const t = useTranslations('playerWiki');
  const tm = useTranslations('timeAgo');
  const [expanded, setExpanded] = useState<string | null>(null);
  const remaining = Math.max(0, total - revisions.length);

  return (
    <Sheet open={open} onClose={onClose} label={t('historyTitle')} frame>
      <div className="pw-hist">
        <h2 className="pw-hist__title">
          {t('historyTitle')} <span>{total}</span>
        </h2>
        <p className="pw-hist__sub">{t('historySub')}</p>
        <ul className="pw-hist__list">
          {revisions.map((r) => {
            const open = expanded === r.id;
            const done = reported.has(r.id) || r.reportedByMe;
            return (
              <li key={r.id} className={`pw-rev${r.reverted ? ' pw-rev--off' : ''}`}>
                <button
                  type="button"
                  className="pw-rev__main"
                  aria-expanded={open}
                  onClick={() => {
                    setExpanded(open ? null : r.id);
                    if (!open) onExpand(r.id);
                  }}
                >
                  <span className="pw-rev__meta">
                    <b>{r.mine ? t('me') : r.nick}</b>
                    <span>{agoLabel(r.minutesAgo, tm)}</span>
                  </span>
                  <span className="pw-rev__sum">{r.summary}</span>
                  <span className="pw-rev__stat">
                    {r.added > 0 ? <span className="pw-add">+{r.added}</span> : null}
                    {r.removed > 0 ? <span className="pw-rm">−{r.removed}</span> : null}
                    {r.pending ? <span className="pw-pend">{t('pendingDelete')}</span> : null}
                  </span>
                </button>
                {open && r.lines === null ? <p className="pw-ws__empty">{t('diffLoading')}</p> : null}
                {open && r.hidden ? <p className="pw-ws__empty">{t('revisionHidden')}</p> : null}
                {open && r.lines !== null && r.lines.length > 0 ? (
                  <ul className="pw-rev__diff">
                    {r.lines.map((l, i) => (
                      <li key={i} className={l.kind === 'add' ? 'pw-add' : 'pw-rm pw-rm--line'}>
                        {l.kind === 'add' ? '+ ' : '− '}
                        {l.text}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {r.mine || r.reverted ? null : (
                  <button
                    type="button"
                    className="pw-rev__rep"
                    disabled={done}
                    onClick={() => onReport(r.id)}
                  >
                    <FlagIcon />
                    {done ? t('reported') : t('report')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {remaining > 0 ? (
          <button type="button" className="pl-more pl-more--solo" onClick={onMore}>
            {t('historyMore', { n: remaining })}
            <MoreChevron />
          </button>
        ) : null}
      </div>
    </Sheet>
  );
}
