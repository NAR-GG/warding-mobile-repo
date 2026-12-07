'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DetailHeader } from 'warding-ui';

import { goBack, pushWebDepth, requestNavigate } from '@/shared/bridge';
import { useSnack } from '@/shared/ui';

import { blockAction, deletePostAction, notificationAction, reportAction } from '../api/actions';
import { MoreSheet, ReportSheet, type MoreAction } from './PostMenus';

/**
 * 글 상세 헤더.
 *
 * 클라이언트 경계가 여기인 이유: `onBack` 핸들러를 만드는 쪽이 클라이언트여야
 * 한다. 서버 컴포넌트에서 함수를 넘기면 런타임에 터진다.
 *
 * 우측은 Dart `post_detail_screen.dart` 와 같다 — **이 글 알림 켬/끔 벨**(끄면 댓글·답글
 * 알림이 안 온다)과 **`⋯` 더보기**(내 글은 수정·삭제, 남의 글은 신고·차단).
 */
export function PostHeader({
  postId,
  boardTeamId,
  boardTeamCode,
  mine,
  authorMemberId,
  notificationEnabled,
  loggedIn,
}: {
  postId: number;
  boardTeamId: number | null;
  boardTeamCode: string | null;
  mine: boolean;
  authorMemberId: number | null;
  notificationEnabled: boolean;
  loggedIn: boolean;
}) {
  const t = useTranslations('community.post');
  const tc = useTranslations('community');
  const router = useRouter();
  const snack = useSnack();
  const [bell, setBell] = useState(notificationEnabled);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);

  // 네이티브는 게시판 이름을 제목으로 쓴다 — 팀 게시판은 팀 **코드**(이름은 길어서 잘린다).
  const title =
    boardTeamId === null
      ? t('boardAll')
      : boardTeamCode
        ? t('boardTeam', { team: boardTeamCode })
        : t('headerTitle');

  const failed = () => snack.show(tc('actionFailed'));

  async function onBell() {
    if (!loggedIn) {
      requestNavigate('login');
      return;
    }
    const r = await notificationAction(postId);
    if (r.kind === 'unauthorized') requestNavigate('login');
    else if (r.kind === 'failed') failed();
    else {
      setBell(r.value);
      snack.show(r.value ? tc('notificationOn') : tc('notificationOff'));
    }
  }

  async function onPick(action: MoreAction) {
    setMenu(false);
    if (action === 'edit') {
      pushWebDepth();
      router.push(`/community/write?edit=${postId}`);
      return;
    }
    if (action === 'delete') {
      const r = await deletePostAction(postId);
      if (r.kind === 'unauthorized') requestNavigate('login');
      else if (r.kind === 'failed') failed();
      else goBack();
      return;
    }
    if (!loggedIn) {
      requestNavigate('login');
      return;
    }
    if (action === 'report') {
      setReport(true);
      return;
    }
    if (authorMemberId === null) return;
    const r = await blockAction(postId, authorMemberId);
    if (r.kind === 'ok') {
      snack.show(tc('blockDone'));
      goBack();
    } else if (r.kind === 'unauthorized') requestNavigate('login');
    else failed();
  }

  return (
    <>
      <DetailHeader
        title={title}
        onBack={goBack}
        trailing={
          <>
            <button type="button" className="post-head__icon" onClick={() => void onBell()} aria-pressed={bell} aria-label={t('notifyToggle')}>
              <BellIcon on={bell} />
            </button>
            <button type="button" className="post-head__icon post-head__icon--more" onClick={() => setMenu(true)} aria-label={t('moreMenu')}>
              <span className="post-head__dots" />
            </button>
          </>
        }
      />
      <MoreSheet open={menu} mine={mine} onClose={() => setMenu(false)} onPick={(a) => void onPick(a)} />
      <ReportSheet
        open={report}
        onClose={() => setReport(false)}
        onSubmit={async (reason, detail) => {
          setReport(false);
          const r = await reportAction({ targetType: 'POST', targetId: postId, reason, detail });
          if (r.kind === 'ok') snack.show(tc('report.done'));
          else if (r.kind === 'unauthorized') requestNavigate('login');
          else failed();
        }}
      />
      {snack.node}
    </>
  );
}

/** Material `notifications_none` / `notifications_off_outlined`(Dart 와 같은 아이콘). */
function BellIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d={
          on
            ? 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z'
            : 'M20 18.69L7.84 6.14 5.27 3.49 4 4.76l2.8 2.8v.01c-.52.99-.8 2.16-.8 3.42v5l-2 2v1h13.73l2 2L21 19.72l-1-1.03zM12 22c1.11 0 2-.89 2-2h-4c0 1.11.89 2 2 2zm-6-4v-6.02c0-.78.17-1.53.47-2.19L16 18H6zm6-12.5c2.49 0 4 2.02 4 4.5v2.17l2 2V11c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68c-.15.03-.29.08-.42.12l1.74 1.74c.22-.03.45-.04.68-.04z'
        }
      />
    </svg>
  );
}
