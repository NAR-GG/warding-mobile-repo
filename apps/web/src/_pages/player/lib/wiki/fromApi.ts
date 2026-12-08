import type {
  PlayerWiki,
  PlayerWikiInfo,
  PlayerWikiRevision,
  PlayerWikiRevisionDetail,
  PlayerWikiRevisionPage,
  PlayerWikiSection,
} from 'warding-api';

import type { InfoField, InfoRow, WikiData, WikiDiffLine, WikiRevision, WikiSection } from './types';

/**
 * 서버 응답(`warding-api` 의 `PlayerWiki*`) ↔ 화면 모델(`types.ts`) 변환 — **순수 함수만**이라 네트워크 없이 테스트한다.
 *
 * 화면 모델이 서버 모양과 다른 곳: 섹션·문단·이력 id 는 문자열(편집 화면 임시 id 와 섞어 쓴다), "N분 전" 은
 * 서버가 정한 `now` 로 계산한 숫자(하이드레이션 불일치 방지), 이력의 펼침 본문(`lines`)은 목록에 없어 `null`.
 */

/** 화면 잠금 필드 → 서버 신청 항목(`POST .../info-requests` 의 `field`). */
export const INFO_API_FIELD = {
  realName: 'REAL_NAME',
  birth: 'BIRTH_DATE',
  nationality: 'NATIONALITY',
  hometown: 'BIRTHPLACE',
  team: 'TEAM',
} as const satisfies Record<InfoField, string>;

/** 서버가 검토 중이라고 돌려주는 항목 이름 → 화면 필드. */
const INFO_FIELD_OF = Object.fromEntries(Object.entries(INFO_API_FIELD).map(([k, v]) => [v, k])) as Record<
  string,
  InfoField
>;

/** 서버가 `status` 로 주는 값 중 화면이 아는 유일한 것 — 신고 확정으로 되돌려진 수정. 목록은 스펙에 없다(아래 `isReverted`). */
const REVERTED_STATUS = 'REVERTED';

/**
 * 되돌려진 수정인가. **`status` 값 목록이 스펙에 없다** — 신고 확정 시 "위키 수정은 되돌린다"는 설명만 있어
 * `REVERTED` 를 그 뜻으로 읽는다. 다른 값이면 false(흐리게 그리지 않고 신고 버튼을 둔다). 실서버 이력이 비어
 * 있어 값을 실측하지 못했다 — 다르면 이 상수만 고친다.
 */
export const isReverted = (status: string): boolean => status.trim().toUpperCase() === REVERTED_STATUS;

/** `now` 기준 몇 분 전인지. 시각을 모르거나 미래(시계 어긋남)면 0 — 화면은 "방금" 으로 그린다. */
export function minutesSince(at: Date | null, now: Date): number {
  if (at === null) return 0;
  return Math.max(0, Math.floor((now.getTime() - at.getTime()) / 60_000));
}

/** `2000-07-22` → `2000.07.22`(목업 표기). 형식이 다르면 그대로 둔다. */
export function formatBirthDate(v: string | null): string | null {
  if (v === null) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.replaceAll('-', '.') : v;
}

/** 소속 한 줄 — 서버 `teamName` 과 포지션. 둘 다 없으면 null. `position` 은 `positionFromRole` 을 묶어 넘긴다. */
export function wikiTeamLabel(info: PlayerWikiInfo, position: (role: string) => string): string | null {
  const parts = [info.teamName ?? '', info.role === null ? '' : position(info.role)].filter((x) => x !== '');
  return parts.length === 0 ? null : parts.join(' · ');
}

export function toWikiSections(sections: readonly PlayerWikiSection[]): WikiSection[] {
  return sections.map((s) => ({
    id: s.id,
    title: s.title,
    base: s.basic,
    gone: s.pendingDelete,
    paragraphs: s.paragraphs.map((p) => ({ id: p.id, text: p.text, deleted: p.pendingDelete })),
  }));
}

export function toInfoRows(info: PlayerWikiInfo, pendingFields: readonly string[], team: string | null): InfoRow[] {
  const pending = new Set(pendingFields.map((f) => INFO_FIELD_OF[f]).filter((f): f is InfoField => f !== undefined));
  const value: Record<InfoField, string | null> = {
    realName: info.realName,
    birth: formatBirthDate(info.birthDate),
    nationality: info.nationality,
    hometown: info.birthplace,
    team,
  };
  // 화면 순서는 잠금 필드 순서(`INFO_FIELDS`)다.
  return (['realName', 'birth', 'nationality', 'hometown', 'team'] as const).map((field) => ({
    field,
    value: value[field],
    pending: pending.has(field),
  }));
}

export function toRevision(r: PlayerWikiRevision, now: Date): WikiRevision {
  const where = r.sectionTitles.filter((t) => t !== '').join(', ');
  const what = r.summary === null ? '' : r.summary.trim();
  return {
    id: String(r.id),
    nick: r.memberName,
    minutesAgo: minutesSince(r.createdAt, now),
    summary: [where, what].filter((x) => x !== '').join(' · '),
    added: r.addedChars,
    removed: r.removedChars,
    pending: r.pendingDeletes > 0,
    reverted: isReverted(r.status),
    // 서버가 "내 수정" 을 알려주지 않는다 — 저장 직후의 새 이력만 `withOwnRevision` 이 표시한다.
    mine: false,
    lines: null,
    hidden: false,
    reportedByMe: r.reportedByMe,
  };
}

export function toWikiData(
  wiki: PlayerWiki,
  page: PlayerWikiRevisionPage,
  now: Date,
  team: string | null,
): WikiData {
  const revisions = page.items.map((r) => toRevision(r, now));
  const first = revisions[0];
  return {
    info: toInfoRows(wiki.info, wiki.pendingInfoFields, team),
    sections: toWikiSections(wiki.sections),
    revisions,
    // 이력 수가 목록보다 작게 올 일은 없지만, 어긋나도 "더 보기 -n" 이 되지 않게 목록 길이를 하한으로 둔다.
    revisionTotal: Math.max(wiki.revisionCount, revisions.length),
    lastEdit: first === undefined ? null : { nick: first.nick, minutesAgo: first.minutesAgo },
    editBlocked: wiki.editBlocked,
    version: wiki.version,
    nextCursor: page.nextCursor,
  };
}

/**
 * 저장 직후 받은 새 데이터에서, **이전 목록에 없던 가장 최신 이력**을 내 수정으로 표시한다(`mine` → 신고 버튼 없음,
 * 마지막 편집 닉네임은 `''` = "나"). 그 사이 다른 사람이 저장한 경우와 구분할 수 없어 최신 한 건만 본다.
 */
export function withOwnRevision(prev: WikiData, next: WikiData): WikiData {
  const newest = next.revisions[0];
  if (newest === undefined || prev.revisions.some((r) => r.id === newest.id)) return next;
  return {
    ...next,
    revisions: [{ ...newest, mine: true }, ...next.revisions.slice(1)],
    lastEdit: { nick: '', minutesAgo: newest.minutesAgo },
  };
}

type Flat = Map<string, { text: string; pendingDelete: boolean }>;
const flatten = (sections: readonly PlayerWikiSection[]): Flat => {
  const m: Flat = new Map();
  for (const s of sections) for (const p of s.paragraphs) m.set(`${s.id}/${p.id}`, p);
  return m;
};

/**
 * 이력 상세(수정 직전·직후 전체 본문) → 펼침에 그릴 바뀐 줄. 문단 단위다 — 없어졌거나 "삭제 검토 중" 이 된 문단은 `rm`,
 * 새 문단은 `add`, 글이 바뀐 문단은 `rm` + `add`. 새 섹션은 제목을 `add`, 사라진 섹션은 제목을 `rm` 으로 한 줄 둔다.
 * `hidden`(신고 확정으로 가려짐)이면 본문을 그리지 않으려고 빈 배열이다.
 */
export function toDiffLines(detail: PlayerWikiRevisionDetail): WikiDiffLine[] {
  if (detail.hidden) return [];
  const lines: WikiDiffLine[] = [];
  const beforeSections = new Map(detail.before.map((s) => [s.id, s]));
  const afterSections = new Map(detail.after.map((s) => [s.id, s]));
  for (const s of detail.after) if (!beforeSections.has(s.id)) lines.push({ kind: 'add', text: s.title });
  for (const s of detail.before) if (!afterSections.has(s.id)) lines.push({ kind: 'rm', text: s.title });

  const before = flatten(detail.before);
  const after = flatten(detail.after);
  for (const [key, b] of before) {
    const a = after.get(key);
    if (a === undefined || (a.pendingDelete && !b.pendingDelete)) lines.push({ kind: 'rm', text: b.text });
    else if (a.text !== b.text) lines.push({ kind: 'rm', text: b.text }, { kind: 'add', text: a.text });
  }
  for (const [key, a] of after) if (!before.has(key)) lines.push({ kind: 'add', text: a.text });
  return lines;
}

/** 저장 요청 한 섹션 — `packages/api` 의 `PlayerWikiSaveSection` 과 같은 모양이다(서버 전용 모듈이라 따로 적는다). */
export type SaveSection = {
  id: string | null;
  title: string;
  paragraphs: { id: string | null; text: string }[];
};

/**
 * 편집 결과(`applyDraft` 의 `sections`)를 저장 요청의 섹션 배열로 옮긴다.
 *
 * - **전체**를 보낸다(순서 포함). 기본 섹션은 빠지면 서버가 400 이라 항상 들어간다.
 * - **"삭제 검토 중"(`deleted`·`gone`)은 보내지 않는다** — 서버는 "빠진 문단·자유 섹션을 삭제 검토 중으로 남긴다".
 *   이미 검토 중이던 것도 같은 규칙으로 빠진다(서버가 다시 보내도 검토 상태를 유지하는지는 실서버로 확인하지 못했다).
 * - 새 문단·섹션은 `id: null`. 판별은 임시 id 모양이 아니라 **이전 본문(`before`)에 있던 id 인지**로 한다 —
 *   서버 id 형식을 모르기 때문이다.
 */
export function toSaveSections(sections: readonly WikiSection[], before: readonly WikiSection[]): SaveSection[] {
  const knownSections = new Set(before.map((s) => s.id));
  const knownParagraphs = new Set(before.flatMap((s) => s.paragraphs.map((p) => `${s.id}/${p.id}`)));
  return sections
    .filter((s) => !s.gone)
    .map((s) => {
      const sectionKnown = knownSections.has(s.id);
      return {
        id: sectionKnown ? s.id : null,
        title: s.title,
        paragraphs: s.paragraphs
          .filter((p) => !p.deleted)
          .map((p) => ({ id: sectionKnown && knownParagraphs.has(`${s.id}/${p.id}`) ? p.id : null, text: p.text })),
      };
    });
}
