'use client';

import { useTranslations } from 'next-intl';

import { dateKeyAt, timeKeyAt, useUtcOffset } from '@/shared/lib';
import { Sheet } from '@/shared/ui';

import type { PostDraft } from '../lib/postDraft';

/** `yyyy.MM.dd HH:mm`(Dart `DateFormat('yyyy.MM.dd HH:mm')`) — 기기 시간대(쿠키 오프셋)로 그린다. */
function stamp(ms: number, utcOffset: number): string {
  const d = new Date(ms);
  return `${dateKeyAt(d, utcOffset).replaceAll('-', '.')} ${timeKeyAt(d, utcOffset)}`;
}

/** 드래프트에 투표가 붙어 있는가 — 목록에 '투표' 뱃지를 단다. */
function hasPoll(d: PostDraft): boolean {
  return d.poll !== undefined;
}

/**
 * 임시저장 목록 시트 — Dart `community_draft_sheet.dart`.
 *
 * 행을 탭하면 그 드래프트를 고르고(시트가 닫히며 부르는 쪽이 에디터에 채운다), 휴지통 아이콘은 시트를
 * 닫지 않고 목록에서만 뺀다. 최대 높이는 화면의 70%.
 */
export function DraftSheet({
  open,
  drafts,
  onPick,
  onDelete,
  onClose,
}: {
  open: boolean;
  drafts: PostDraft[];
  onPick: (draft: PostDraft) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
}) {
  const t = useTranslations('communityWrite');
  const utcOffset = useUtcOffset();
  return (
    <Sheet open={open} onClose={onClose} label={t('draftListTitle')}>
      <div className="draft-sheet">
        <h2 className="draft-sheet__title">{t('draftListTitle')}</h2>
        <div className="draft-sheet__divider" />
        {drafts.length === 0 ? (
          <p className="draft-sheet__empty">{t('draftEmptyList')}</p>
        ) : (
          <ul className="draft-sheet__list">
            {drafts.map((d) => (
              <li key={d.id} className="draft-sheet__row">
                <button type="button" className="draft-sheet__pick" onClick={() => onPick(d)}>
                  <span className="draft-sheet__top">
                    <span className="draft-sheet__name">{d.title.trim() === '' ? t('draftUntitled') : d.title}</span>
                    {d.editPostId !== undefined ? <span className="draft-sheet__badge">{t('draftEditingBadge')}</span> : null}
                    {hasPoll(d) ? <span className="draft-sheet__badge">{t('pollLabel')}</span> : null}
                  </span>
                  <span className="draft-sheet__date">{stamp(d.savedAt, utcOffset)}</span>
                </button>
                <button type="button" className="draft-sheet__delete" aria-label={t('draftDelete')} onClick={() => onDelete(d.id)}>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
}
