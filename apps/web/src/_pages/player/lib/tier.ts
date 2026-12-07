import type { PlayerSoloAccount, PlayerSoloRecent } from 'warding-api';

import { tierCrest } from './format';

/**
 * 기록 탭 솔랭 티어 표시안 — spec 미결("A 3칸 + 작은 아이콘 / B 엠블럼 카드 + 최근 10판 점").
 *
 * 목업 메인 화면이 택한 **A 를 기본값**으로 둔다. 팀이 B 로 정하면 이 상수만 바꾼다
 * (두 안 모두 구현돼 있다).
 */
export type TierVariant = 'A' | 'B';

export const TIER_VARIANT: TierVariant = 'A';

/** 티어 표시에 쓰는 값. 없는 값은 null(화면이 "-" 로 그린다 — spec 결정). */
export type TierSummary = {
  /** 엠블럼 에셋 이름(`/images/tiers/{asset}.webp`). 모르는 티어면 null. */
  asset: string | null;
  /** 티어 이름 — `Master 75LP` 의 앞부분. */
  name: string | null;
  lp: number | null;
  /** 최근 판 수·승·패(`recent` 가 없으면 0). */
  games: number;
  wins: number;
  losses: number;
  /** 최근 → 과거 순 승패 점(최대 10). */
  dots: boolean[];
};

/** 대표 계정 — 솔랭 중인 계정을 먼저, 없으면 티어가 있는 첫 계정. */
export function mainAccount(accounts: readonly PlayerSoloAccount[]): PlayerSoloAccount | null {
  return (
    accounts.find((a) => a.live && a.tier !== null && a.tier !== '') ??
    accounts.find((a) => a.tier !== null && a.tier !== '') ??
    null
  );
}

/** `Master 75LP` → 이름 `Master`, LP 75. 모양이 다르면 가능한 만큼만. */
export function parseTier(tier: string | null): { name: string | null; lp: number | null } {
  const raw = (tier ?? '').trim();
  if (raw === '') return { name: null, lp: null };
  const m = /(\d[\d,]*)\s*LP/i.exec(raw);
  const lp = m?.[1] !== undefined ? Number(m[1].replace(/,/g, '')) : null;
  const name = raw.replace(/\s*\d[\d,]*\s*LP/i, '').trim();
  return { name: name === '' ? null : name, lp: Number.isFinite(lp) ? lp : null };
}

export function summarizeTier(
  accounts: readonly PlayerSoloAccount[],
  recent: PlayerSoloRecent | undefined,
): TierSummary {
  const main = mainAccount(accounts);
  const { name, lp } = parseTier(main?.tier ?? null);
  const crest = tierCrest(main?.tier ?? null);
  return {
    asset: crest?.asset ?? null,
    name,
    lp,
    games: recent?.games ?? 0,
    wins: recent?.wins ?? 0,
    losses: recent?.losses ?? 0,
    dots: (recent?.results ?? []).slice(0, 10),
  };
}
