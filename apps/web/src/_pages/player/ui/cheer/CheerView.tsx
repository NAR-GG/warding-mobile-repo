'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button } from 'warding-ui';

import { requestNavigate } from '@/shared/bridge';
import { timeAgo, useUtcOffset } from '@/shared/lib';
import { ReportSheet, Sheet, useSnack } from '@/shared/ui';
import { RatingComposeSheet } from '@/widgets/rating-sheet';
import { Avatar } from '@/widgets/review-card';
import { ReviewSection, ReviewTile } from '@/widgets/review-list';

import { MESSAGE_MAX, clampMessage, messageLength, validateMessage, withReported } from '../../lib/cheer/rules';
import type { CheerData, CheerMessage } from '../../lib/cheer/types';
import { formatCount } from '../../lib/format';

/**
 * 응원 탭의 클라이언트 경계(목업 응원 탭 + ⑧ 신고 사유).
 *
 * - **응원하기**: 상시 응원은 "이번 주 응원"에 바로 쌓인다(spec 결정). 서버 API 가 없어 이 화면의
 *   숫자만 올린다. 히어로에는 응원 버튼이 없다(결정) — 응원은 여기서만 한다.
 * - **한마디**: 40자 직접 작성(빠른 문구 칩 없음 — 결정). 작성은 평점 남기기와 같은 시트(`RatingComposeSheet`,
 *   별점만 뺀다 — 한마디는 별점이 없다), 목록은 평점 목록과 같은 타일(`ReviewTile`)이다.
 *   한마디마다 ⋯ 메뉴 → 남의 글은 신고, 내 글은 삭제.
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
  const utcOffset = useUtcOffset();
  const snack = useSnack();
  const now = new Date(nowIso);

  const [weekly, setWeekly] = useState(data.weeklyCount);
  const [pop, setPop] = useState(0);
  const [messages, setMessages] = useState<CheerMessage[]>(data.messages);
  const [total, setTotal] = useState(data.messageTotal);
  const [input, setInput] = useState('');
  const [writing, setWriting] = useState(false);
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
  const openWrite = () => {
    if (needLogin()) return;
    setWriting(true);
  };
  const post = () => {
    if (needLogin() || !checked.ok) return;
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
    setWriting(false);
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

      {data.ranking.length > 0 ? (
        <>
          <header className="comment-section__head">
            <h2 className="comment-section__title">{t('rankingTitle')}</h2>
            <span className="comment-section__count">{t('rankingSub')}</span>
          </header>
          <ol className="pl-card pc-rank">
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
              nickname={m.mine ? t('me') : m.nickname}
              // 한마디에는 프로필 사진·응원팀 정보가 없다(예시 데이터) — 기본 실루엣, 팀 로고 자리는 그리지 않는다.
              avatar={<Avatar url={null} size={32} />}
              time={{ iso: m.createdAt, label: timeAgo(new Date(m.createdAt), now, tAgo, utcOffset) }}
              text={m.text}
              actions={
                <>
                  <button
                    type="button"
                    className="pc-like"
                    aria-label={t('like')}
                    aria-pressed={liked.has(m.id)}
                    onClick={() => {
                      if (!needLogin()) toggleLike(m.id);
                    }}
                  >
                    {liked.has(m.id) ? '♥' : '♡'} {m.likes + (liked.has(m.id) ? 1 : 0)}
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
        submitDisabled={!checked.ok}
        onSubmit={post}
      />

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
