'use client';

import { useEffect, useRef, useState } from 'react';
import type { PlayerSubscription, TeamSubscription } from 'warding-api';
import { CommonButton } from 'warding-ui';

import { goBack, requestNavigate } from '@/shared/bridge';
import { WebLink } from '@/shared/ui';

import {
  loadMySubscriptionsAction,
  savePlayerAlarmAction,
  saveTeamAlarmAction,
} from '../api/actions';
import {
  changedBy,
  decodeStash,
  encodeStash,
  mergeUnsaved,
  playerAlarmOf,
  STASH_KEY,
  teamAlarmOf,
} from '../lib/alarms';

type Tab = 'team' | 'player';
type TeamFlag = keyof ReturnType<typeof teamAlarmOf>;

const teamId = (t: TeamSubscription) => t.teamId;
const playerId = (p: PlayerSubscription) => p.playerId;

const OBJECTS: { key: TeamFlag; label: string }[] = [
  { key: 'killEnabled', label: '킬' },
  { key: 'baronEnabled', label: '바론' },
  { key: 'dragonEnabled', label: '드래곤' },
  { key: 'towerEnabled', label: '타워' },
  { key: 'inhibitorEnabled', label: '억제기' },
];

function readStash() {
  try {
    const raw = sessionStorage.getItem(STASH_KEY);
    sessionStorage.removeItem(STASH_KEY);
    return decodeStash(raw, Date.now());
  } catch {
    return null;
  }
}

export function MySubscriptionSettingForm({
  initialTeams,
  initialPlayers,
}: {
  initialTeams: TeamSubscription[];
  initialPlayers: PlayerSubscription[];
}) {
  const [tab, setTab] = useState<Tab>('team');
  const [savedTeams, setSavedTeams] = useState(initialTeams);
  const [savedPlayers, setSavedPlayers] = useState(initialPlayers);
  const [teams, setTeams] = useState(initialTeams);
  const [players, setPlayers] = useState(initialPlayers);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginNeeded, setLoginNeeded] = useState(false);
  // 비동기 로드가 끝났을 때 그 사이 편집을 잃지 않게 최신 값을 ref 로 본다.
  const live = useRef({ savedTeams, savedPlayers, teams, players });
  live.current = { savedTeams, savedPlayers, teams, players };

  // 구독 관리 화면을 다녀오면 서버 구독 목록이 바뀌었을 수 있다 → 다시 받고,
  // 저장 전 편집(보관본 + 지금 편집)만 얹는다(Dart `load(keepUnsaved: true)`).
  // 편집한 항목만 얹는다 — 안 건드린 항목은 서버의 새 값을 따라간다.
  useEffect(() => {
    let alive = true;
    const stash = readStash();
    if (stash) {
      setTeams((cur) => mergeUnsaved(cur, stash.teams, teamId));
      setPlayers((cur) => mergeUnsaved(cur, stash.players, playerId));
    }
    void loadMySubscriptionsAction().then((r) => {
      if (!alive) return;
      if (r.kind === 'unauthorized') return setLoginNeeded(true);
      if (r.kind !== 'ok') return;
      const c = live.current;
      const editedTeams = [
        ...(stash?.teams ?? []),
        ...changedBy(c.savedTeams, c.teams, teamId, teamAlarmOf).map((x) => x.after),
      ];
      const editedPlayers = [
        ...(stash?.players ?? []),
        ...changedBy(c.savedPlayers, c.players, playerId, playerAlarmOf).map((x) => x.after),
      ];
      setSavedTeams(r.value.teams);
      setSavedPlayers(r.value.players);
      setTeams(mergeUnsaved(r.value.teams, editedTeams, teamId));
      setPlayers(mergeUnsaved(r.value.players, editedPlayers, playerId));
    });
    return () => {
      alive = false;
    };
  }, []);

  const teamChanges = changedBy(savedTeams, teams, teamId, teamAlarmOf);
  const playerChanges = changedBy(savedPlayers, players, playerId, playerAlarmOf);
  const dirty = teamChanges.length + playerChanges.length > 0;

  function patchTeam(id: number, patch: Partial<TeamSubscription>) {
    setTeams((l) => l.map((t) => (t.teamId === id ? { ...t, ...patch } : t)));
  }
  function patchPlayer(id: number, patch: Partial<PlayerSubscription>) {
    setPlayers((l) => l.map((p) => (p.playerId === id ? { ...p, ...patch } : p)));
  }

  // 구독 관리로 넘어가기 직전, 저장 전 편집을 세션에 맡긴다.
  function stashBeforeLeave() {
    if (!dirty) return;
    try {
      sessionStorage.setItem(STASH_KEY, encodeStash(
          {
            teams: teamChanges.map((c) => c.after),
            players: playerChanges.map((c) => c.after),
          },
          Date.now(),
        ));
    } catch {
      // 보관 실패는 편집만 잃는 것이다 — 이동을 막지 않는다.
    }
  }

  async function onDone() {
    if (!dirty || saving) return;
    setSaving(true);
    setError(null);
    let teamFailed = false;
    let playerFailed = false;
    let unauthorized = false;

    // Dart 와 같다: 바뀐 것만 차례로 PUT, 성공분은 기준선을 옮기고 실패분은 되돌린다.
    for (const { before, after } of teamChanges) {
      const r = await saveTeamAlarmAction(after.teamId, teamAlarmOf(after));
      if (r.kind === 'ok') {
        setSavedTeams((l) => l.map((t) => (t.teamId === after.teamId ? after : t)));
      } else {
        teamFailed = true;
        unauthorized ||= r.kind === 'unauthorized';
        setTeams((l) => l.map((t) => (t.teamId === after.teamId ? before : t)));
      }
    }
    for (const { before, after } of playerChanges) {
      const r = await savePlayerAlarmAction(after.playerId, playerAlarmOf(after));
      if (r.kind === 'ok') {
        setSavedPlayers((l) => l.map((p) => (p.playerId === after.playerId ? after : p)));
      } else {
        playerFailed = true;
        unauthorized ||= r.kind === 'unauthorized';
        setPlayers((l) => l.map((p) => (p.playerId === after.playerId ? before : p)));
      }
    }

    if (unauthorized) {
      requestNavigate('login');
      setSaving(false);
      return;
    }
    if (!teamFailed && !playerFailed) {
      try {
        sessionStorage.removeItem(STASH_KEY);
      } catch {
        // 무시
      }
      goBack();
      return;
    }
    setError(
      teamFailed ? '팀 알림 설정을 저장하지 못했어요' : '선수 알림 설정을 저장하지 못했어요',
    );
    setSaving(false);
  }

  if (loginNeeded) return <p className="activity-empty">로그인 후 사용 가능</p>;

  return (
    <>
      <section className="ss-manage">
        <h2 className="ss-section-title">구독 관리</h2>
        <div onClickCapture={stashBeforeLeave}>
          <WebLink href="/subscription-settings" className="ss-manage__row">
            <span>팀/ 선수 구독 관리</span>
            <span aria-hidden="true">›</span>
          </WebLink>
        </div>
        <p className="ss-desc">마이구독 설정 페이지로 이동합니다.</p>
      </section>

      <h2 className="ss-section-title ss-section-title--pad">구독 알림 세부 설정</h2>
      <div className="activity-tabs" role="tablist">
        {(['team', 'player'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`activity-tab${tab === t ? ' activity-tab--on' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'team' ? '팀' : '선수'}
          </button>
        ))}
      </div>

      {tab === 'team' ? (
        teams.length === 0 ? (
          <p className="ss-empty">구독중인 팀이 없어요.</p>
        ) : (
          teams.map((t) => (
            <section key={t.teamId} className="account-card ss-card">
              <div className="ss-card__head">
                {t.teamImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="ss-logo" src={t.teamImageUrl} alt="" />
                ) : (
                  <span className="ss-logo" />
                )}
                <span className="ss-card__name">{t.teamName}</span>
              </div>
              <Toggle
                label="세트 시작 알림"
                on={t.setStartEnabled}
                onChange={(v) => patchTeam(t.teamId, { setStartEnabled: v })}
              />
              <Toggle
                label="세트 종료 알림"
                on={t.setEndEnabled}
                onChange={(v) => patchTeam(t.teamId, { setEndEnabled: v })}
              />
              <Toggle
                label="라이브 이벤트 알림"
                on={t.liveEventEnabled}
                onChange={(v) => patchTeam(t.teamId, { liveEventEnabled: v })}
              />
              {t.liveEventEnabled ? (
                <div className="ss-objects">
                  {OBJECTS.map((o) => (
                    <label key={o.key} className="ss-check">
                      <input
                        type="checkbox"
                        checked={t[o.key]}
                        onChange={(e) => patchTeam(t.teamId, { [o.key]: e.target.checked })}
                      />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
              ) : null}
            </section>
          ))
        )
      ) : players.length === 0 ? (
        <p className="ss-empty">구독중인 선수가 없어요.</p>
      ) : (
        players.map((p) => (
          <section key={p.playerId} className="account-card ss-card">
            <div className="ss-card__head">
              <span className="ss-card__name">
                {p.teamCode ? `${p.teamCode} ${p.playerName}` : p.playerName}
              </span>
            </div>
            <Toggle
              label="솔랭 시작 알림"
              on={p.startEnabled}
              onChange={(v) => patchPlayer(p.playerId, { startEnabled: v })}
            />
            <Toggle
              label="솔랭 종료 알림"
              on={p.endEnabled}
              onChange={(v) => patchPlayer(p.playerId, { endEnabled: v })}
            />
          </section>
        ))
      )}

      {error ? (
        <p className="account-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pref-done">
        <CommonButton variant="light" disabled={!dirty || saving} onClick={onDone}>
          완료
        </CommonButton>
      </div>
    </>
  );
}

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="ss-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className={`pref-switch${on ? ' pref-switch--on' : ''}`}
        onClick={() => onChange(!on)}
      />
    </div>
  );
}
