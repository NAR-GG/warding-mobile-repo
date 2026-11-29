'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { ReportSheet, useSnack } from '@/shared/ui';

import {
  applyDraft,
  localWikiWriter,
  mockOlderRevisions,
  newId,
  type DraftSection,
  type InfoField,
  type WikiData,
} from '../../lib/wiki';
import { agoLabel, splitCareer } from './format';
import { HistorySheet } from './HistorySheet';
import { InfoRequestSheet } from './InfoRequestSheet';
import { ClockIcon, LockIcon, PenIcon } from './WikiIcons';
import { WikiEditor } from './WikiEditor';

/** 이력 "더 보기" 한 번에 붙는 개수. */
const MORE_STEP = 14;

/**
 * 위키 탭의 **클라이언트 경계** — 기본 정보 카드·팬 위키·편집·이력·신청·신고의 상태를 쥔다.
 * 첫 화면 내용은 서버(`WikiTab`)가 `initial` 로 내려줘 SSR 로 그려진다(비로그인도 읽는다).
 *
 * 비로그인이 편집·신청·신고를 누르면 `requestNavigate('login')` 으로 네이티브 로그인에 맡긴다.
 * **쓰기는 서버로 보내지 않는다**(백엔드 설계 전) — `localWikiWriter` 를 거쳐 이 컴포넌트의 상태만
 * 바꾼다. 서버가 생기면 `WikiWriter` 구현만 바꾸고, 실패는 거절로 받아 되돌린다.
 */
export function WikiPanel({
  playerId,
  loggedIn,
  initial,
}: {
  playerId: number;
  loggedIn: boolean;
  initial: WikiData;
}) {
  const t = useTranslations('playerWiki');
  const tm = useTranslations('timeAgo');
  const [data, setData] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reported, setReported] = useState<ReadonlySet<string>>(new Set());
  const { show, node } = useSnack();

  const needLogin = (): boolean => {
    if (loggedIn) return false;
    requestNavigate('login');
    return true;
  };

  /** 저장 성공이면 true — 편집 화면은 그때만 닫혀 실패해도 초안이 남는다. */
  const save = async (draft: DraftSection[], summary: string): Promise<boolean> => {
    const result = applyDraft(data.sections, draft, {
      summary,
      fallbackTitle: t('newSectionTitle'),
      fallbackSummary: t('defaultSummary'),
    });
    if (result.revision === null) {
      setEditing(false);
      show(t('noChange'));
      return true;
    }
    const { revision } = result;
    try {
      await localWikiWriter.saveEdit(playerId, {
        summary: revision.summary,
        sections: result.sections,
        added: revision.added,
        removed: revision.removed,
        pending: revision.pending,
      });
    } catch {
      show(t('saveFailed'));
      return false;
    }
    setEditing(false);
    setData((d) => ({
      ...d,
      sections: result.sections,
      revisions: [
        { ...revision, id: newId('me'), nick: '', minutesAgo: 0, mine: true, reverted: false },
        ...d.revisions,
      ],
      revisionTotal: d.revisionTotal + 1,
      lastEdit: { nick: '', minutesAgo: 0 },
    }));
    show(revision.pending ? t('savedPending') : t('saved'));
    return true;
  };

  const submitRequest = async (request: {
    field: InfoField;
    proposed: string;
    evidenceUrl: string;
    memo: string;
  }) => {
    setRequesting(false);
    try {
      await localWikiWriter.requestInfoChange(playerId, request);
    } catch {
      show(t('requestFailed'));
      return;
    }
    setData((d) => ({
      ...d,
      info: d.info.map((r) => (r.field === request.field ? { ...r, pending: true } : r)),
    }));
    show(t('requestDone'));
  };

  const submitReport = async (reason: string, detail?: string) => {
    const id = reportTarget;
    setReportTarget(null);
    if (id === null) return;
    try {
      await localWikiWriter.reportRevision(playerId, id, reason, detail);
    } catch {
      show(t('reportFailed'));
      return;
    }
    setReported((s) => new Set(s).add(id));
    show(t('reportDone'));
  };

  const last = data.lastEdit;
  const mine = last !== null && last.nick === '';

  return (
    <div className="pw">
      <div className="pl-section">
        <h2 className="pl-section__title">{t('infoTitle')}</h2>
      </div>
      <div className="pl-card">
        <div className="pw-kv__head">
          <span className="pw-kv__lock">
            <LockIcon />
            {t('infoLocked')}
          </span>
        </div>
        {data.info.map((r) => (
          <div key={r.field} className="pw-kv__row">
            <span className="pw-kv__k">{t(`field.${r.field}`)}</span>
            <span className="pw-kv__v">{r.value ?? '-'}</span>
            {r.pending ? (
              <span className="pw-pend">{t('requestPending')}</span>
            ) : (
              <span className="pw-kv__lockicon">
                <LockIcon />
              </span>
            )}
          </div>
        ))}
        <div className="pw-kv__cta">
          <Button
            variant="set1"
            onClick={() => {
              if (!needLogin()) setRequesting(true);
            }}
          >
            {t('requestOpen')}
          </Button>
        </div>
      </div>

      <div className="pl-section">
        <h2 className="pl-section__title pw-grow">{t('wikiTitle')}</h2>
        <button
          type="button"
          className={`pw-sec__edit${data.editBlocked ? ' pw-sec__edit--off' : ''}`}
          disabled={data.editBlocked}
          onClick={() => {
            if (!needLogin()) setEditing(true);
          }}
        >
          {data.editBlocked ? <LockIcon /> : <PenIcon />}
          {t('edit')}
        </button>
      </div>

      {data.editBlocked ? (
        <div className="pl-card pw-ban" role="status">
          <b>{t('blockedTitle')}</b>
          {t('blockedBody')}
        </div>
      ) : null}

      <div className="pl-card">
        {data.sections.map((s) => (
          <div key={s.id} className="pw-ws">
            <h3 className="pw-ws__h">
              {s.title}
              {s.gone ? <em className="pw-pend">{t('sectionPending')}</em> : null}
            </h3>
            {s.paragraphs.length === 0 ? (
              <p className="pw-ws__empty">{t('emptySection')}</p>
            ) : s.id === 'career' ? (
              <ul className="pw-cl">
                {s.paragraphs.map((p) => {
                  const c = splitCareer(p.text);
                  return (
                    <li key={p.id}>
                      {c !== null ? <span>{c.period}</span> : null}
                      {c !== null ? c.name : p.text}
                      {p.deleted ? <em className="pw-pend">{t('pendingDelete')}</em> : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              s.paragraphs.map((p) => (
                <p key={p.id} className="pw-ws__p">
                  {p.text}
                  {p.deleted ? <em className="pw-pend">{t('pendingDelete')}</em> : null}
                </p>
              ))
            )}
          </div>
        ))}
        <div className="pw-foot">
          <ClockIcon />
          <span>
            {last === null
              ? t('noHistory')
              : `${agoLabel(last.minutesAgo, tm)} · ${t('lastEdit', { nick: mine ? t('me') : last.nick })}`}
          </span>
          <button type="button" className="pw-foot__hist" onClick={() => setHistoryOpen(true)}>
            {t('historyCount', { n: data.revisionTotal })}
          </button>
        </div>
      </div>

      <WikiEditor open={editing} sections={data.sections} onClose={() => setEditing(false)} onSave={save} />
      <InfoRequestSheet
        open={requesting}
        onClose={() => setRequesting(false)}
        rows={data.info}
        onSubmit={submitRequest}
      />
      <HistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        revisions={data.revisions}
        total={data.revisionTotal}
        reported={reported}
        onReport={(id) => {
          if (needLogin()) return;
          setHistoryOpen(false);
          setReportTarget(id);
        }}
        onMore={() =>
          setData((d) => {
            const older = d.revisions.filter((r) => r.id.startsWith('old-')).length;
            return { ...d, revisions: [...d.revisions, ...mockOlderRevisions(older, MORE_STEP)] };
          })
        }
      />
      <ReportSheet
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        onSubmit={(reason, detail) => void submitReport(reason, detail)}
      />
      {node}
    </div>
  );
}
