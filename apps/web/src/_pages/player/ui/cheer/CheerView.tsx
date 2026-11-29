'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { requestNavigate } from '@/shared/bridge';
import { timeAgo } from '@/shared/lib';
import { ReportSheet, Sheet, useSnack } from '@/shared/ui';

import { MESSAGE_MAX, validateMessage, withReported } from '../../lib/cheer/rules';
import type { CheerData, CheerMessage } from '../../lib/cheer/types';
import { formatCount } from '../../lib/format';

/**
 * 응원 탭의 클라이언트 경계(목업 응원 탭 + ⑧ 신고 사유).
 *
 * - **응원하기**: 상시 응원은 "이번 주 응원"에 바로 쌓인다(spec 결정). 서버 API 가 없어 이 화면의
 *   숫자만 올린다. 히어로에는 응원 버튼이 없다(결정) — 응원은 여기서만 한다.
 * - **한마디**: 40자 직접 작성(빠른 문구 칩 없음 — 결정). 한마디마다 ⋯ 메뉴 → 남의 글은 신고, 내 글은 삭제.
 * - **신고**: 공용 `ReportSheet`. 접수되면 그 한마디는 "신고한 한마디예요" 로 접힌다(목업). 2회 누적 차단은 서버 몫.
 *
 * 쓰기는 전부 로컬 상태다(백엔드 설계 전). 비회원이 쓰기를 누르면 로그인으로 보낸다.
 */
export function CheerView({
  data,
  playerName,
  loggedIn,
  nowIso,
}: {
  data: CheerData;
  playerName: string;
  loggedIn: boolean;
  nowIso: string;
}) {
  const t = useTranslations('playerCheer');
  const tAgo = useTranslations();
  const snack = useSnack();
  const now = new Date(nowIso);

  const [weekly, setWeekly] = useState(data.weeklyCount);
  const [pop, setPop] = useState(0);
  const [messages, setMessages] = useState<CheerMessage[]>(data.messages);
  const [total, setTotal] = useState(data.messageTotal);
  const [input, setInput] = useState('');
  const [liked, setLiked] = useState<ReadonlySet<string>>(new Set());
  const [reported, setReported] = useState<ReadonlySet<string>>(new Set());
  const [menuFor, setMenuFor] = useState<CheerMessage | null>(null);
  const [reportFor, setReportFor] = useState<CheerMessage | null>(null);
  const seq = useRef(0);

  const needLogin = () => {
    if (loggedIn) return false;
    requestNavigate('login');
    return true;
  };

  const cheer = () => {
    if (needLogin()) return;
    setWeekly((n) => n + 1);
    setPop((n) => n + 1);
    snack.show(t('cheered', { name: playerName }), { ms: 1500 });
  };

  const checked = validateMessage(input);
  const post = () => {
    if (needLogin()) return;
    if (!checked.ok) {
      snack.show(t('emptyInput'), { ms: 1500 });
      return;
    }
    seq.current += 1;
    const created = new Date();
    setMessages((prev) => [
      {
        id: `local-${seq.current}`,
        nickname: t('me'),
        text: checked.text,
        createdAt: created.toISOString(),
        likes: 0,
        mine: true,
      },
      ...prev,
    ]);
    setTotal((n) => n + 1);
    setInput('');
    snack.show(t('posted'), { ms: 1500 });
  };

  const toggleLike = (id: string) =>
    setLiked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="pc">
      <div className="pc-card pc-week">
        <div>
          <small>{t('weeklyLabel', { name: playerName })}</small>
          <b key={pop} className={pop > 0 ? 'pc-week__n pc-week__n--pop' : 'pc-week__n'}>
            {formatCount(weekly)}
          </b>
        </div>
        <button type="button" className="pc-btn" onClick={cheer}>
          {t('cheerButton')}
        </button>
      </div>

      {data.ranking.length > 0 ? (
        <>
          <h2 className="pc-sec">
            {t('rankingTitle')}
            <small>{t('rankingSub')}</small>
          </h2>
          <ol className="pc-card pc-rank">
            {data.ranking.map((r) => (
              <li key={r.rank} className={r.mine ? 'pc-rank__row pc-rank__row--me' : 'pc-rank__row'}>
                <b>{r.rank}</b>
                <span>{r.mine ? t('me') : r.nickname}</span>
                <em>{formatCount(r.count)}</em>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      <h2 className="pc-sec">
        {t('messagesTitle')}
        <small>{t('messagesCount', { n: formatCount(total) })}</small>
      </h2>
      <form
        className={`pc-compose${checked.ok ? '' : ' pc-compose--empty'}`}
        onSubmit={(e) => {
          e.preventDefault();
          post();
        }}
      >
        <input
          value={input}
          maxLength={MESSAGE_MAX}
          autoComplete="off"
          enterKeyHint="send"
          placeholder={t('inputPlaceholder', { name: playerName, max: MESSAGE_MAX })}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit">{t('submit')}</button>
      </form>

      {messages.length === 0 ? (
        <p className="pc-empty">{t('noMessages')}</p>
      ) : (
        <ul className="pc-card pc-msgs">
          {messages.map((m) =>
            reported.has(m.id) ? (
              <li key={m.id} className="pc-msg pc-msg--gone">
                {t('reportedMessage')}
              </li>
            ) : (
              <li key={m.id} className="pc-msg">
                <b>{m.mine ? t('me') : m.nickname}</b>
                <p>{m.text}</p>
                <small>{timeAgo(new Date(m.createdAt), now, tAgo)}</small>
                <div className="pc-msg__act">
                  <button
                    type="button"
                    className="pc-msg__like"
                    aria-label={t('like')}
                    aria-pressed={liked.has(m.id)}
                    onClick={() => {
                      if (!needLogin()) toggleLike(m.id);
                    }}
                  >
                    {liked.has(m.id) ? '♥' : '♡'} {m.likes + (liked.has(m.id) ? 1 : 0)}
                  </button>
                  <button type="button" className="pc-msg__more" aria-label={t('more')} onClick={() => setMenuFor(m)}>
                    ⋯
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <Sheet open={menuFor !== null} onClose={() => setMenuFor(null)} label={t('more')} frame>
        <div className="pc-menu">
          {menuFor?.mine === true ? (
            <button
              type="button"
              className="pc-menu__row pc-menu__row--red"
              onClick={() => {
                const id = menuFor.id;
                setMessages((prev) => prev.filter((m) => m.id !== id));
                setTotal((n) => Math.max(0, n - 1));
                setMenuFor(null);
                snack.show(t('deleted'), { ms: 1500 });
              }}
            >
              {t('menuDelete')}
            </button>
          ) : (
            <button
              type="button"
              className="pc-menu__row pc-menu__row--red"
              onClick={() => {
                const target = menuFor;
                setMenuFor(null);
                if (target === null || needLogin()) return;
                setReportFor(target);
              }}
            >
              {t('menuReport')}
            </button>
          )}
        </div>
      </Sheet>

      <ReportSheet
        open={reportFor !== null}
        onClose={() => setReportFor(null)}
        onSubmit={() => {
          // 사유(reason·detail)는 서버가 없어 보내지 않는다 — 연동 시 여기서 보낸다.
          if (reportFor !== null) setReported((prev) => withReported(prev, reportFor.id));
          setReportFor(null);
          snack.show(t('reported'));
        }}
      />
      {snack.node}
    </div>
  );
}
