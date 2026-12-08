'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button, Card } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { ReportSheet, useSnack } from '@/shared/ui';

import {
  loadMoreRevisionsAction,
  loadRevisionLinesAction,
  requestInfoChangeAction,
  saveWikiAction,
} from '../../api/wikiActions';
import {
  applyDraft,
  toSaveSections,
  withOwnRevision,
  type DraftSection,
  type InfoField,
  type WikiData,
} from '../../lib/wiki';
import { agoLabel, splitCareer } from './format';
import { HistorySheet } from './HistorySheet';
import { InfoRequestSheet } from './InfoRequestSheet';
import { ClockIcon, LockIcon, PenIcon } from './WikiIcons';
import { WikiEditor } from './WikiEditor';

/**
 * 위키 탭의 **클라이언트 경계** — 기본 정보 카드·팬 위키·편집·이력·신청·신고의 상태를 쥔다.
 * 첫 화면 내용은 서버(`WikiTab`)가 `initial` 로 내려줘 SSR 로 그려진다(비로그인도 읽는다).
 *
 * 비로그인이 편집·신청·신고를 누르면 `requestNavigate('login')` 으로 네이티브 로그인에 맡긴다.
 *
 * 쓰기는 서버 액션(`api/wikiActions`)으로 나간다 — **저장**(섹션 전체 + `baseVersion`)은 성공하면 서버가 돌려준
 * 새 위키로 상태를 갈아끼우고, 409(그 사이 누가 저장)면 최신 위키로 갈아끼우며 알리고, 403(편집 차단)이면 편집을
 * 막는다. **정보 수정 신청**도 서버로 간다(같은 항목이 검토 중이면 409).
 * **이력 신고는 아직 서버로 가지 않는다** — 모바일 신고 엔드포인트가 스펙에 없다. 접수 표시는 이 화면 상태뿐이라
 * 새로고침하면 사라진다(서버가 주는 `reportedByMe` 만 남는다).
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
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingLines = useRef<ReadonlySet<string>>(new Set());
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
      const r = await saveWikiAction(
        playerId,
        data.version,
        revision.summary,
        toSaveSections(result.sections, data.sections),
      );
      switch (r.kind) {
        case 'ok':
          setEditing(false);
          setData((prev) => withOwnRevision(prev, r.data));
          show(revision.pending ? t('savedPending') : t('saved'));
          return true;
        case 'conflict':
          // 그 사이 누가 저장했다 — 내 초안은 옛 본문 기준이라 그대로 보내지 않고 최신 본문으로 갈아끼운다.
          setEditing(false);
          if (r.data !== null) setData(r.data);
          show(t('conflict'));
          return true;
        case 'blocked':
          setEditing(false);
          setData((d) => ({ ...d, editBlocked: true }));
          show(t('saveBlocked'));
          return true;
        case 'unauthorized':
          requestNavigate('login');
          return false;
        default:
          show(t('saveFailed'));
          return false;
      }
    } catch {
      show(t('saveFailed'));
      return false;
    }
  };

  const submitRequest = async (request: {
    field: InfoField;
    proposed: string;
    evidenceUrl: string;
    memo: string;
  }) => {
    setRequesting(false);
    const markPending = () =>
      setData((d) => ({
        ...d,
        info: d.info.map((r) => (r.field === request.field ? { ...r, pending: true } : r)),
      }));
    try {
      const r = await requestInfoChangeAction(
        playerId,
        request.field,
        request.proposed,
        request.evidenceUrl,
        request.memo,
      );
      if (r.kind === 'ok') {
        markPending();
        show(t('requestDone'));
      } else if (r.kind === 'duplicate') {
        markPending();
        show(t('requestDuplicate'));
      } else if (r.kind === 'unauthorized') {
        requestNavigate('login');
      } else {
        show(t('requestFailed'));
      }
    } catch {
      show(t('requestFailed'));
    }
  };

  /** 신고는 서버로 보내지 않는다(위 주석) — 사유는 받지만 이 화면에 접수 표시만 한다. */
  const submitReport = (_reason: string, _detail?: string) => {
    const id = reportTarget;
    setReportTarget(null);
    if (id === null) return;
    setReported((s) => new Set(s).add(id));
    show(t('reportDone'));
  };

  const loadMore = async () => {
    if (loadingMore || data.nextCursor === null) return;
    setLoadingMore(true);
    try {
      const r = await loadMoreRevisionsAction(playerId, data.nextCursor);
      if (r === null) {
        show(t('moreFailed'));
        return;
      }
      setData((d) => {
        const have = new Set(d.revisions.map((x) => x.id));
        return {
          ...d,
          revisions: [...d.revisions, ...r.revisions.filter((x) => !have.has(x.id))],
          nextCursor: r.nextCursor,
        };
      });
    } catch {
      show(t('moreFailed'));
    } finally {
      setLoadingMore(false);
    }
  };

  /** 이력 한 줄을 처음 펼칠 때 바뀐 문단을 받는다(목록 응답에는 본문이 없다). */
  const expand = async (id: string) => {
    const rev = data.revisions.find((r) => r.id === id);
    if (rev === undefined || rev.lines !== null || loadingLines.current.has(id)) return;
    loadingLines.current = new Set(loadingLines.current).add(id);
    try {
      const r = await loadRevisionLinesAction(playerId, Number(id));
      if (r === null) {
        show(t('diffFailed'));
        return;
      }
      setData((d) => ({
        ...d,
        revisions: d.revisions.map((x) => (x.id === id ? { ...x, lines: r.lines, hidden: r.hidden } : x)),
      }));
    } catch {
      show(t('diffFailed'));
    } finally {
      const next = new Set(loadingLines.current);
      next.delete(id);
      loadingLines.current = next;
    }
  };

  const last = data.lastEdit;
  const mine = last !== null && last.nick === '';

  return (
    <div className="pw">
      <div className="pl-section">
        <h2 className="pl-section__title">{t('infoTitle')}</h2>
      </div>
      <Card>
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
      </Card>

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
        <Card className="pw-ban" role="status">
          <b>{t('blockedTitle')}</b>
          {t('blockedBody')}
        </Card>
      ) : null}

      <Card>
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
      </Card>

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
        onMore={() => void loadMore()}
        onExpand={(id) => void expand(id)}
      />
      <ReportSheet
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        onSubmit={submitReport}
      />
      {node}
    </div>
  );
}
