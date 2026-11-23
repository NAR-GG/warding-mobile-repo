'use client';

import { useTranslations } from 'next-intl';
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

const OBJECTS: { key: TeamFlag; label: 'kill' | 'baron' | 'dragon' | 'tower' | 'inhibitor' }[] = [
  { key: 'killEnabled', label: 'kill' },
  { key: 'baronEnabled', label: 'baron' },
  { key: 'dragonEnabled', label: 'dragon' },
  { key: 'towerEnabled', label: 'tower' },
  { key: 'inhibitorEnabled', label: 'inhibitor' },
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
  const t = useTranslations('mySubscriptionSetting');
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
      teamFailed ? t('teamSaveFailed') : t('playerSaveFailed'),
    );
    setSaving(false);
  }

  if (loginNeeded) return <p className="activity-empty">{t('loginRequired')}</p>;

  return (
    <>
      <section className="ss-manage">
        <h2 className="ss-label">{t('manage')}</h2>
        <div onClickCapture={stashBeforeLeave}>
          <WebLink href="/subscription-settings" className="ss-manage__card">
            <span className="ss-manage__row">
              <span className="ss-manage__title">{t('manageTeamPlayer')}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ss-manage__chev" src="/icons/chevron-right.svg" alt="" />
            </span>
            <span className="ss-manage__desc">{t('manageDesc')}</span>
          </WebLink>
        </div>
      </section>

      <section className="ss-detail">
        <h2 className="ss-label">{t('alarmDetail')}</h2>
        <div className="ss-ctabs" role="tablist">
          {(['team', 'player'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={`ss-ctab${tab === k ? ' ss-ctab--on' : ''}`}
              onClick={() => setTab(k)}
            >
              {k === 'team' ? t('tabTeam') : t('tabPlayer')}
            </button>
          ))}
        </div>
        <div className="ss-panel">
          {tab === 'team' ? (
            teams.length === 0 ? (
              <p className="ss-empty">{t('noTeam')}</p>
            ) : (
              teams.map((tm) => (
                <div key={tm.teamId} className="ss-block">
                  <div className="ss-block__head">
                    {tm.teamImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="ss-logo" src={tm.teamImageUrl} alt="" />
                    ) : (
                      <span className="ss-logo" />
                    )}
                    <span className="ss-block__name">{tm.teamName}</span>
                  </div>
                  <Toggle
                    label={t('setStart')}
                    on={tm.setStartEnabled}
                    onChange={(v) => patchTeam(tm.teamId, { setStartEnabled: v })}
                  />
                  <Toggle
                    label={t('setEnd')}
                    on={tm.setEndEnabled}
                    onChange={(v) => patchTeam(tm.teamId, { setEndEnabled: v })}
                  />
                  <Toggle
                    label={t('liveEvent')}
                    on={tm.liveEventEnabled}
                    onChange={(v) => patchTeam(tm.teamId, { liveEventEnabled: v })}
                  />
                  {tm.liveEventEnabled ? (
                    <div className="ss-objects">
                      <div className="ss-objects__card">
                        {OBJECTS.map((o) => (
                          <button
                            key={o.key}
                            type="button"
                            role="checkbox"
                            aria-checked={tm[o.key]}
                            className={`ss-check${tm[o.key] ? ' ss-check--on' : ''}`}
                            onClick={() => patchTeam(tm.teamId, { [o.key]: !tm[o.key] })}
                          >
                            <span className="ss-check__icon" aria-hidden="true" />
                            <span>{t(o.label)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ))
            )
          ) : players.length === 0 ? (
            <p className="ss-empty">{t('noPlayer')}</p>
          ) : (
            players.map((p) => (
              <div key={p.playerId} className="ss-block">
                <div className="ss-block__head ss-block__head--player">
                  {p.playerImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="ss-avatar" src={p.playerImageUrl} alt="" />
                  ) : (
                    <span className="ss-avatar" />
                  )}
                  <span className="ss-block__name">
                    {p.teamCode ? `${p.teamCode} ${p.playerName}` : p.playerName}
                  </span>
                </div>
                <Toggle
                  label={t('soloStart')}
                  on={p.startEnabled}
                  onChange={(v) => patchPlayer(p.playerId, { startEnabled: v })}
                />
                <Toggle
                  label={t('soloEnd')}
                  on={p.endEnabled}
                  onChange={(v) => patchPlayer(p.playerId, { endEnabled: v })}
                />
              </div>
            ))
          )}
        </div>
      </section>

      {error ? (
        <p className="account-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pref-done">
        <CommonButton variant="light" disabled={!dirty || saving} onClick={onDone}>
          {t('done')}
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
