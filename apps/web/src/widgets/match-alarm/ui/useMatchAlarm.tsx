'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import {
  matchAlarmOnAction,
  matchAlarmStatusAction,
  removeMatchAlarmAction,
  saveMatchAlarmAction,
} from '../api/actions';
import { DEFAULT_MATCH_ALARM, type MatchAlarmDraft } from '../model/draft';
import { MatchAlarmSheet, type MatchAlarmDecision } from './MatchAlarmSheet';

/**
 * 경기 알림 벨 한 개의 상태와 시트 — 선수 페이지·경기 상세가 같이 쓴다.
 *
 * Dart `_loadMatchAlarm` / `_onMatchAlarm` 의 흐름이다. 로그인하지 않았거나 조회가
 * 실패하면 미구독으로 둔다. 결과 문구는 `onToast` 로 호출부에 넘긴다.
 *
 * **쓰기 요청 형태는 실서버로 확인하지 못했다**(`packages/api` match-alarm 주석 참고).
 */
export function useMatchAlarm({
  matchId,
  loggedIn,
  homeName,
  awayName,
  homeLogoUrl,
  awayLogoUrl,
  onLogin,
  onToast,
  initialOn,
  aboveNav,
}: {
  matchId: string;
  loggedIn: boolean;
  homeName: string;
  awayName: string;
  /** 시트 헤더의 팀 로고(없으면 빈 원). */
  homeLogoUrl?: string | null;
  awayLogoUrl?: string | null;
  onLogin: () => void;
  onToast: (message: string) => void;
  /**
   * 구독 여부를 호출부가 이미 알면 넘긴다(목록처럼 카드가 많은 곳 — 카드마다 같은 조회가
   * 나가지 않게). `null` 은 아직 모른다(미구독으로 그린다). 생략하면 훅이 직접 조회한다.
   */
  initialOn?: boolean | null;
  /** 탭 화면에서 쓰면 true(시트가 네이티브 네비에 가려지지 않게). */
  aboveNav?: boolean;
}): { on: boolean; onTap: () => void; sheet: ReactNode } {
  const t = useTranslations('matchAlarm');
  const [on, setOn] = useState(false);
  const [sheet, setSheet] = useState<{ key: number; initial: MatchAlarmDraft } | null>(null);
  const seq = useRef(0);
  // 마운트 때 시작한 조회가 쓰기 성공 뒤에 도착하면 방금 바뀐 상태를 덮는다 —
  // 한 번이라도 직접 바꿨으면 조회 결과는 버린다.
  const wrote = useRef(false);

  useEffect(() => {
    if (initialOn === undefined) return;
    if (!wrote.current && typeof initialOn === 'boolean') setOn(initialOn);
  }, [initialOn]);

  useEffect(() => {
    if (initialOn !== undefined) return;
    if (!loggedIn || matchId === '') return;
    let alive = true;
    void matchAlarmOnAction(matchId).then((v) => {
      if (alive && !wrote.current && v !== null) setOn(v);
    });
    return () => {
      alive = false;
    };
  }, [loggedIn, matchId, initialOn]);

  const onTap = useCallback(() => {
    if (!loggedIn) {
      onLogin();
      return;
    }
    void (async () => {
      let initial: MatchAlarmDraft = DEFAULT_MATCH_ALARM;
      if (on) {
        // 현재 설정을 못 읽어도 끄기는 할 수 있어야 한다 — 기본값으로 연다.
        const st = await matchAlarmStatusAction(matchId);
        if (st !== null) initial = st;
      }
      seq.current += 1;
      setSheet({ key: seq.current, initial });
    })();
  }, [loggedIn, on, matchId, onLogin]);

  async function onDecide(d: MatchAlarmDecision) {
    setSheet(null);
    if (d.kind === 'off') {
      const r = await removeMatchAlarmAction(matchId);
      if (r.kind === 'ok') {
        wrote.current = true;
        setOn(false);
        onToast(t('removed'));
      } else {
        if (r.kind === 'unauthorized') onLogin();
        onToast(t('removeFailed'));
      }
      return;
    }
    const wasOn = on;
    const r = await saveMatchAlarmAction(matchId, wasOn, d.draft);
    if (r.kind === 'unauthorized') {
      onLogin();
      return;
    }
    if (wasOn) {
      // 수정이 실패해도 알림은 여전히 켜져 있다.
      onToast(
        r.kind === 'ok'
          ? t('updated')
          : t('updateFailed'),
      );
    } else if (r.kind === 'ok') {
      wrote.current = true;
      setOn(true);
      onToast(t('registered'));
    } else {
      onToast(t('registerFailed'));
    }
  }

  return {
    on,
    onTap,
    sheet:
      sheet !== null ? (
        <MatchAlarmSheet
          key={sheet.key}
          open
          initial={sheet.initial}
          subscribed={on}
          homeName={homeName}
          awayName={awayName}
          homeLogoUrl={homeLogoUrl}
          awayLogoUrl={awayLogoUrl}
          aboveNav={aboveNav}
          onClose={() => setSheet(null)}
          onDecide={(d) => void onDecide(d)}
        />
      ) : null,
  };
}
