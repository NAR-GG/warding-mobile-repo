'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { timeAgo, useUtcOffset } from '@/shared/lib';
import { ReportSheet, Sheet, useSnack } from '@/shared/ui';
import { RatingComposeSheet } from '@/widgets/rating-sheet';
import { Avatar } from '@/widgets/review-card';
import { ReviewSection, ReviewTile } from '@/widgets/review-list';

import {
  deleteCheerMessageAction,
  loadMoreCheerMessagesAction,
  postCheerMessageAction,
  sendCheerAction,
  setCheerLikeAction,
} from '../../api/cheerActions';
import { appendMessages, withLike } from '../../lib/cheer/map';
import {
  MESSAGE_MAX,
  cheerBatches,
  clampMessage,
  messageLength,
  validateMessage,
  withReported,
} from '../../lib/cheer/rules';
import type { CheerData, CheerMessage, CheerRankRow } from '../../lib/cheer/types';
import { formatCount } from '../../lib/format';

/** 응원 연타를 모아 보내기까지 기다리는 시간(ms) — 마지막 탭 뒤 이만큼 조용하면 한 번에 보낸다. */
const CHEER_FLUSH_MS = 800;

/**
 * 응원 탭의 클라이언트 경계(목업 응원 탭 + ⑧ 신고 사유).
 *
 * - **응원하기**: 상시 응원은 "이번 주 응원"에 바로 쌓인다(spec 결정). 숫자는 **낙관적으로** 올리고, 연타는
 *   모아서(`CHEER_FLUSH_MS`) 서버에 `count`(1~30)로 한 번 보낸다. 실패·속도 제한(429)이면 보내지 못한 만큼
 *   되돌리고 안내한다. 탭을 떠나거나 화면이 가려지면 남은 것을 바로 보낸다. **히어로의 "이번 주 응원 N" 은
 *   서버가 그린 값이라 이 탭에서 응원해도 새로고침 전까지는 그대로다**(히어로에는 응원 버튼이 없다 — 결정).
 * - **한마디**: 40자 직접 작성(빠른 문구 칩 없음 — 결정). 작성은 평점 남기기와 같은 시트(`RatingComposeSheet`,
 *   별점만 뺀다 — 한마디는 별점이 없다), 목록은 평점 목록과 같은 타일(`ReviewTile`)이다. 쓰기·삭제·공감은
 *   서버 액션이고, 공감·삭제는 낙관적으로 바꾸고 실패하면 되돌린다. 목록이 더 있으면 "더 보기"로 이어 받는다.
 * - **신고**: 공용 `ReportSheet`. 접수되면 그 한마디는 "신고한 한마디예요" 로 접힌다(목업). **신고는 아직
 *   서버로 가지 않는다** — 모바일 신고 엔드포인트가 스펙에 없어(커뮤니티 신고가 선수 한마디를 대상으로
 *   받는지 확인되지 않았다) 이 화면 상태만 바꾼다. 2회 누적 차단은 서버 몫이다.
 *
 * 비회원이 쓰기를 누르면 로그인으로 보낸다. 편집 차단 회원(403 `PLAYER_FAN_EDIT_BLOCKED`)은 안내만 한다.
 */
export function CheerView({
  playerId,
  data,
  playerName,
  loggedIn,
  nowIso,
}: {
  playerId: number;
  data: CheerData;
  playerName: string;
  loggedIn: boolean;
  nowIso: string;
}) {
  const t = useTranslations('playerCheer');
  const tAgo = useTranslations();
  const utcOffset = useUtcOffset();
  const snack = useSnack();
  const snackRef = useRef(snack);
  snackRef.current = snack;
  const now = new Date(nowIso);

  const [weekly, setWeekly] = useState(data.weeklyCount);
  const [ranking, setRanking] = useState<CheerRankRow[]>(data.ranking);
  const [pop, setPop] = useState(0);
  const [messages, setMessages] = useState<CheerMessage[]>(data.messages);
  const [total, setTotal] = useState(data.messageTotal);
  const [cursor, setCursor] = useState<number | null>(data.nextCursor);
  const [input, setInput] = useState('');
  const [writing, setWriting] = useState(false);
  const [posting, setPosting] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reported, setReported] = useState<ReadonlySet<number>>(new Set());
  const [menuFor, setMenuFor] = useState<CheerMessage | null>(null);
  const [reportFor, setReportFor] = useState<CheerMessage | null>(null);
  const likeBusy = useRef<Set<number>>(new Set());
  const pending = useRef(0);
  const sending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const needLogin = () => {
    if (loggedIn) return false;
    requestNavigate('login');
    return true;
  };

  /** 쓰기 실패를 안내로 바꾼다 — 만료는 로그인으로, 차단·속도 제한·일반 실패는 스낵바. */
  const failed = useCallback(
    (kind: 'unauthorized' | 'blocked' | 'rateLimited' | 'failed', fallback: string) => {
      if (kind === 'unauthorized') requestNavigate('login');
      else snackRef.current.show(kind === 'blocked' ? t('blocked') : kind === 'rateLimited' ? t('rateLimited') : fallback);
    },
    [t],
  );

  /** 모아 둔 응원을 보낸다. 한 번에 하나씩(순서 유지) — 도는 중 쌓인 것은 같은 반복이 이어 보낸다. */
  const flush = useCallback(async () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (sending.current) return;
    sending.current = true;
    try {
      while (pending.current > 0) {
        const batch = cheerBatches(pending.current)[0] ?? 0;
        if (batch === 0) break;
        pending.current -= batch;
        const r = await sendCheerAction(playerId, batch);
        if (r.kind === 'ok') {
          // 서버 합계에 아직 못 보낸(보내는 동안 더 누른) 것을 얹는다.
          setWeekly(r.value.weeklyCount + pending.current);
          setRanking(r.value.ranking);
        } else {
          // 보내지 못한 만큼(이번 묶음 + 그 사이 쌓인 것)을 되돌린다 — 다시 보내도 같은 이유로 막힌다.
          const lost = batch + pending.current;
          pending.current = 0;
          setWeekly((n) => Math.max(0, n - lost));
          failed(r.kind, t('cheerFailed'));
          break;
        }
      }
    } finally {
      sending.current = false;
    }
  }, [playerId, failed, t]);

  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) void flushRef.current();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      void flushRef.current(); // 탭을 떠날 때 남은 응원을 보낸다.
    };
  }, []);

  const cheer = () => {
    if (needLogin()) return;
    pending.current += 1;
    setWeekly((n) => n + 1);
    setPop((n) => n + 1);
    snack.show(t('cheered', { name: playerName }), { ms: 1500 });
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flushRef.current(), CHEER_FLUSH_MS);
  };

  const checked = validateMessage(input);
  const openWrite = () => {
    if (needLogin()) return;
    setWriting(true);
  };
  const post = async () => {
    if (needLogin() || !checked.ok || posting) return;
    setPosting(true);
    const r = await postCheerMessageAction(playerId, checked.text);
    setPosting(false);
    if (r.kind !== 'ok') {
      failed(r.kind, t('postFailed'));
      return;
    }
    if (r.value !== null) {
      // 서버가 정한 id·시각으로 목록을 바꿔야 바로 삭제·공감이 된다.
      setMessages(r.value.messages);
      setTotal(r.value.total);
      setCursor(r.value.nextCursor);
    } else {
      setTotal((n) => n + 1);
    }
    setInput('');
    setWriting(false);
    snack.show(t('posted'), { ms: 1500 });
  };

  const toggleLike = async (m: CheerMessage) => {
    if (needLogin() || likeBusy.current.has(m.id)) return;
    const next = !m.liked;
    likeBusy.current.add(m.id);
    setMessages((prev) => withLike(prev, m.id, next));
    const r = await setCheerLikeAction(playerId, m.id, next);
    likeBusy.current.delete(m.id);
    if (r.kind === 'ok') {
      const count = r.value;
      if (count !== null) setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, likes: count } : x)));
    } else {
      setMessages((prev) => withLike(prev, m.id, !next));
      failed(r.kind, t('likeFailed'));
    }
  };

  const remove = async (m: CheerMessage) => {
    const index = messages.findIndex((x) => x.id === m.id);
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    setTotal((n) => Math.max(0, n - 1));
    const r = await deleteCheerMessageAction(playerId, m.id);
    if (r.kind === 'ok') {
      snack.show(t('deleted'), { ms: 1500 });
      return;
    }
    // 되돌린다 — 있던 자리에 다시 끼운다.
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev.slice(0, Math.max(0, index)), m, ...prev.slice(Math.max(0, index))]));
    setTotal((n) => n + 1);
    failed(r.kind, t('deleteFailed'));
  };

  const loadMore = async () => {
    if (cursor === null || loadingMore) return;
    setLoadingMore(true);
    const r = await loadMoreCheerMessagesAction(playerId, cursor);
    setLoadingMore(false);
    if (r.kind !== 'ok') {
      failed(r.kind, t('loadMoreFailed'));
      return;
    }
    setMessages((prev) => appendMessages(prev, r.value.messages));
    setTotal(r.value.total);
    setCursor(r.value.nextCursor);
  };

  return (
    <div className="pc">
      <div className="pl-card pc-week">
        <div>
          <small>{t('weeklyLabel', { name: playerName })}</small>
          <b key={pop} className={pop > 0 ? 'pc-week__n pc-week__n--pop' : 'pc-week__n'}>
            {formatCount(weekly)}
          </b>
        </div>
        <div className="pc-week__btn">
          <Button variant="set1" onClick={cheer}>
            {t('cheerButton')}
          </Button>
        </div>
      </div>

      {ranking.length > 0 ? (
        <>
          <header className="comment-section__head">
            <h2 className="comment-section__title">{t('rankingTitle')}</h2>
            <span className="comment-section__count">{t('rankingSub')}</span>
          </header>
          <ol className="pl-card pc-rank">
            {ranking.map((r) => (
              <li key={r.rank} className={r.mine ? 'pc-rank__row pc-rank__row--me' : 'pc-rank__row'}>
                <b>{r.rank}</b>
                <span>{r.mine ? t('me') : r.nickname || t('anonymous')}</span>
                <em>{formatCount(r.count)}</em>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      <div className="pc-write">
        <Button variant="set1" onClick={openWrite}>
          {t('write')}
        </Button>
      </div>

      <ReviewSection
        flush
        title={t('messagesTitle')}
        countLabel={t('messagesCount', { n: formatCount(total) })}
        empty={messages.length === 0 ? t('noMessages') : null}
      >
        {messages.map((m) =>
          reported.has(m.id) ? (
            <li key={m.id} className="comment-tile comment-tile--gone">
              {t('reportedMessage')}
            </li>
          ) : (
            <ReviewTile
              key={m.id}
              nickname={m.mine ? t('me') : m.nickname || t('anonymous')}
              // 한마디에는 응원팀 정보가 없다 — 프로필 사진만(없으면 기본 실루엣), 팀 로고 자리는 그리지 않는다.
              avatar={<Avatar url={m.avatarUrl} size={32} />}
              time={m.createdAt === null ? null : { iso: m.createdAt, label: timeAgo(new Date(m.createdAt), now, tAgo, utcOffset) }}
              text={m.text}
              actions={
                <>
                  <button
                    type="button"
                    className="pc-like pc-like--icon"
                    aria-label={t('like')}
                    aria-pressed={m.liked}
                    onClick={() => void toggleLike(m)}
                  >
                    {/* 프로필 편집의 팀 하트와 같은 짝 — 선택은 채운 빨강, 아니면 회색 윤곽. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="pc-like__icon"
                      src={m.liked ? '/icons/heart.svg' : '/icons/heart-empty.svg'}
                      alt=""
                      aria-hidden="true"
                    />
                    {m.likes}
                  </button>
                  <button type="button" className="pc-more" aria-label={t('more')} onClick={() => setMenuFor(m)}>
                    ⋯
                  </button>
                </>
              }
            />
          ),
        )}
      </ReviewSection>

      {cursor !== null ? (
        <div className="pc-write">
          <Button variant="set1" onClick={() => void loadMore()} disabled={loadingMore}>
            {t('loadMore')}
          </Button>
        </div>
      ) : null}

      <RatingComposeSheet
        open={writing}
        onClose={() => setWriting(false)}
        title={t('sheetTitle')}
        closeLabel={t('close')}
        subject={{ name: playerName }}
        value={input}
        onChange={(v) => setInput(clampMessage(v))}
        maxLength={MESSAGE_MAX}
        count={messageLength(input)}
        nativeMaxLength={false}
        placeholder={t('inputPlaceholder', { name: playerName, max: MESSAGE_MAX })}
        warning={t('warning')}
        submitLabel={t('submit')}
        submitDisabled={!checked.ok || posting}
        onSubmit={() => void post()}
      />

      <Sheet open={menuFor !== null} onClose={() => setMenuFor(null)} label={t('more')} frame>
        <div className="pc-menu">
          {menuFor?.mine === true ? (
            <button
              type="button"
              className="pc-menu__row pc-menu__row--red"
              onClick={() => {
                const target = menuFor;
                setMenuFor(null);
                void remove(target);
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
          // 신고는 아직 서버로 가지 않는다(모바일 신고 엔드포인트가 스펙에 없다) — 사유(reason·detail)도
          // 보내지 않고 이 화면 상태만 바꾼다. 엔드포인트가 생기면 여기서 보낸다.
          if (reportFor !== null) setReported((prev) => withReported(prev, reportFor.id));
          setReportFor(null);
          snack.show(t('reported'));
        }}
      />
      {snack.node}
    </div>
  );
}
