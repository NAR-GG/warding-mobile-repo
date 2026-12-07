'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ConfirmDialog, DetailHeader } from 'warding-ui';

import {
  blankParagraph,
  blankSection,
  isDirty,
  moveItem,
  toDraft,
  type DraftParagraph,
  type DraftSection,
  type WikiSection,
} from '../../lib/wiki';
import { PlusIcon, TrashIcon } from './WikiIcons';

const SUMMARY_MAX = 40;

/** 내용에 맞춰 높이가 늘어나는 입력칸 — `field-sizing` 은 구형 웹뷰가 몰라 직접 잰다. */
function AutoTextarea({
  value,
  onChange,
  placeholder,
  label,
  className,
  readOnly,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  className: string;
  readOnly?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      className={className}
      value={value}
      readOnly={readOnly}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/**
 * ③ 팬 위키 편집 — 전체 화면(`<dialog>` 모달).
 *
 * 문단 단위로만 편집한다(서식 툴바 없음 — spec 결정). 문단 수정·추가, **왼쪽 ⋮ 손잡이를 끌어 순서 변경**
 * (키보드는 손잡이에서 ↑↓), 문단 삭제 ×, 자유 섹션 추가·삭제. 삭제는 저장해도 사라지지 않고 "삭제 검토 중"
 * 으로 남는다(규칙은 `lib/wiki/edit.ts`). 순서는 **같은 섹션 안에서만** 바꾼다(섹션 사이 이동·섹션 순서는
 * spec 미결이라 넣지 않았다).
 *
 * 저장하지 않은 변경이 있으면 닫기 전에 확인을 받는다. 닫을 때마다 임시본은 버려진다.
 */
export function WikiEditor({
  open,
  sections,
  onClose,
  onSave,
}: {
  open: boolean;
  sections: readonly WikiSection[];
  onClose: () => void;
  /** 저장 성공이면 true. 실패(false)면 이 화면과 초안을 그대로 둔다. */
  onSave: (draft: DraftSection[], summary: string) => Promise<boolean>;
}) {
  const t = useTranslations('playerWiki');
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<DraftSection[]>([]);
  const [summary, setSummary] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ section: string; id: string } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    if (open && !el.open) {
      setDraft(toDraft(sections));
      setSummary('');
      setConfirmClose(false);
      el.showModal();
    }
    if (!open && el.open) el.close();
    // 열릴 때의 sections 로 임시본을 만든다 — 편집 중에 바뀌어도 덮지 않는다.
  }, [open]);

  const requestClose = useCallback(() => {
    // 저장 요청이 나가 있는 동안은 닫지 않는다 — 결과와 화면 상태가 엇갈린다.
    if (saving) return;
    if (isDirty(sections, draft)) setConfirmClose(true);
    else onClose();
  }, [saving, sections, draft, onClose]);

  const patchSection = (sid: string, fn: (s: DraftSection) => DraftSection) =>
    setDraft((d) => d.map((s) => (s.id === sid ? fn(s) : s)));
  const patchParagraph = (sid: string, pid: string, fn: (p: DraftParagraph) => DraftParagraph) =>
    patchSection(sid, (s) => ({ ...s, paragraphs: s.paragraphs.map((p) => (p.id === pid ? fn(p) : p)) }));

  /** 드래그 중 포인터 위치에 맞는 자리로 옮긴다 — 가운데선 위에 있는 형제 개수가 곧 새 인덱스다. */
  const dragMove = (e: PointerEvent<HTMLButtonElement>) => {
    const cur = drag.current;
    if (cur === null) return;
    const list = e.currentTarget.closest('[data-plist]');
    if (list === null) return;
    const items = [...list.querySelectorAll<HTMLElement>(':scope > [data-pid]')];
    const others = items.filter((n) => n.dataset.pid !== cur.id);
    const to = others.filter((n) => {
      const r = n.getBoundingClientRect();
      return e.clientY > r.top + r.height / 2;
    }).length;
    const from = items.findIndex((n) => n.dataset.pid === cur.id);
    if (from >= 0 && from !== to) {
      patchSection(cur.section, (s) => ({ ...s, paragraphs: moveItem(s.paragraphs, from, to) }));
    }
  };
  const dragKey = (e: KeyboardEvent<HTMLButtonElement>, s: DraftSection, index: number) => {
    const to = e.key === 'ArrowUp' ? index - 1 : e.key === 'ArrowDown' ? index + 1 : null;
    if (to === null) return;
    e.preventDefault();
    patchSection(s.id, (x) => ({ ...x, paragraphs: moveItem(x.paragraphs, index, to) }));
  };

  return (
    <>
      <dialog
        ref={ref}
        className="pw-edit"
        aria-label={t('editTitle')}
        onClose={onClose}
        onCancel={(e) => {
          e.preventDefault();
          requestClose();
        }}
      >
        {open ? (
          <div className="pw-edit__card">
            <DetailHeader
              title={t('editTitle')}
              backLabel={t('close')}
              onBack={requestClose}
              trailing={
                // 글쓰기 헤더의 "등록" 과 같은 텍스트 버튼 — 공용 `Button` 은 본문 CTA 크기라 헤더에서 너무 컸다.
                <button
                  type="button"
                  className="write__header-btn write__header-btn--submit"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onSave(draft, summary);
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  {t('save')}
                </button>
              }
            />

            <div className="pw-edit__scroll">
              {/* 저장 중에는 편집 조작 전부를 막는다(fieldset disabled 가 안쪽 입력·버튼을 한꺼번에 끈다). */}
              <fieldset className="pw-edit__fs" disabled={saving}>
                {draft.map((s) => (
                  <section key={s.id} className={`pw-esec${s.remove || s.locked ? ' pw-esec--gone' : ''}`}>
                    <div className="pw-esec__head">
                      {s.base || s.saved ? (
                        <span className="pw-esec__title">{s.title}</span>
                      ) : (
                        <input
                          className="pw-esec__input"
                          value={s.title}
                          maxLength={30}
                          placeholder={t('sectionTitleHint')}
                          aria-label={t('sectionTitleHint')}
                          onChange={(e) => patchSection(s.id, (x) => ({ ...x, title: e.target.value }))}
                        />
                      )}
                      {s.base ? <span className="pw-esec__base">{t('baseSection')}</span> : null}
                      {s.locked ? <span className="pw-pend">{t('sectionPending')}</span> : null}
                      {!s.base && !s.locked ? (
                        <button
                          type="button"
                          className="pw-esec__trash"
                          aria-label={s.remove ? t('undoDelete') : t('deleteSection')}
                          aria-pressed={s.remove}
                          onClick={() => patchSection(s.id, (x) => ({ ...x, remove: !x.remove }))}
                        >
                          <TrashIcon />
                        </button>
                      ) : null}
                      {s.remove && s.saved ? <span className="pw-pend">{t('sectionPending')}</span> : null}
                    </div>

                    <div data-plist>
                      {s.paragraphs.map((p, i) => {
                        const dead = p.remove || p.locked;
                        return (
                          <div key={p.id} data-pid={p.id} className={`pw-para${dead ? ' pw-para--del' : ''}`}>
                            <button
                              type="button"
                              className="pw-para__grip"
                              aria-label={t('moveParagraph')}
                              disabled={dead || s.locked}
                              onPointerDown={(e) => {
                                e.preventDefault();
                                drag.current = { section: s.id, id: p.id };
                                e.currentTarget.setPointerCapture(e.pointerId);
                              }}
                              onPointerMove={dragMove}
                              onPointerUp={() => {
                                drag.current = null;
                              }}
                              onPointerCancel={() => {
                                drag.current = null;
                              }}
                              onKeyDown={(e) => dragKey(e, s, i)}
                            >
                              <i />
                              <i />
                              <i />
                            </button>
                            <AutoTextarea
                              className="pw-para__text"
                              value={p.text}
                              readOnly={dead || s.locked}
                              placeholder={t('paragraphHint')}
                              label={t('paragraphHint')}
                              onChange={(v) => patchParagraph(s.id, p.id, (x) => ({ ...x, text: v }))}
                            />
                            {p.locked ? <span className="pw-para__tag pw-pend">{t('pendingDelete')}</span> : null}
                            {p.remove && !p.locked ? (
                              <span className="pw-para__tag pw-pend">{t('pendingDelete')}</span>
                            ) : null}
                            {!p.locked && !s.locked ? (
                              <button
                                type="button"
                                className="pw-para__x"
                                aria-label={p.remove ? t('undoDelete') : t('deleteParagraph')}
                                aria-pressed={p.remove}
                                onClick={() =>
                                  // 새로 쓴 문단은 검수할 게 없어 바로 지운다.
                                  p.saved
                                    ? patchParagraph(s.id, p.id, (x) => ({ ...x, remove: !x.remove }))
                                    : patchSection(s.id, (x) => ({
                                        ...x,
                                        paragraphs: x.paragraphs.filter((q) => q.id !== p.id),
                                      }))
                                }
                              >
                                ×
                              </button>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                    {s.locked ? null : (
                      <button
                        type="button"
                        className="pw-padd"
                        onClick={() =>
                          patchSection(s.id, (x) => ({ ...x, paragraphs: [...x.paragraphs, blankParagraph()] }))
                        }
                      >
                        {t('addParagraph')}
                      </button>
                    )}
                  </section>
                ))}

                <button type="button" className="pw-addsec" onClick={() => setDraft((d) => [...d, blankSection()])}>
                  <PlusIcon />
                  {t('addSection')}
                </button>

                <label className="pe-field pw-fld pw-fld--pad">
                  <span className="pe-field__label">{t('summaryLabel')}</span>
                  <input
                    className="pe-field__input"
                    value={summary}
                    maxLength={SUMMARY_MAX}
                    placeholder={t('summaryHint')}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </label>

                <div className="pw-notice">
                  <ul>
                    <li>{t('noticeAdd')}</li>
                    <li>{t('noticeDelete')}</li>
                    <li>{t('noticeHistory')}</li>
                  </ul>
                </div>
              </fieldset>
            </div>
          </div>
        ) : null}
      </dialog>
      <ConfirmDialog
        open={confirmClose}
        title={t('discardTitle')}
        message={t('discardMessage')}
        cancelLabel={t('keepEditing')}
        confirmLabel={t('discard')}
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          onClose();
        }}
      />
    </>
  );
}
