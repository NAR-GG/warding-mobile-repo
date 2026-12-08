'use server';

import {
  fetchPlayerWikiRevision,
  fetchPlayerWikiRevisions,
  requestPlayerInfoChange,
  savePlayerWiki,
} from 'warding-api/server';
import { playerFailureCode } from 'warding-api';

import { readAuthToken } from '@/shared/auth/index.server';

import {
  INFO_API_FIELD,
  INFO_FIELDS,
  toDiffLines,
  toRevision,
  type InfoField,
  type SaveSection,
  type WikiData,
  type WikiDiffLine,
  type WikiRevision,
} from '../lib/wiki';
import { loadWikiData, REVISIONS_MORE, wikiReadOptions } from './wikiLoad';

// 위키 쓰기·이력 읽기 서버 액션. **클라이언트가 보낸 값을 믿지 않는다** — id 는 양의 정수, 문자열은 길이 상한,
// 근거 링크는 http(s) 주소만 서버에서 다시 본다. 토큰은 쿠키에서 읽는다(인자로 받지 않는다).

const validId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/** 서버 `PlayerWikiSaveRequest` 의 상한은 스펙에 없다 — 화면(편집기) 규모보다 넉넉히 잡은 방어선이다. */
const LIMITS = { sections: 30, paragraphs: 100, title: 100, text: 2000, summary: 200, proposed: 100, evidence: 300, memo: 200 };

export type WikiSaveResult =
  | { kind: 'ok'; data: WikiData }
  /** 그 사이 누가 저장했다(409). `data` 가 최신 위키 — 화면이 갈아끼우고 안내한다. 못 받았으면 null. */
  | { kind: 'conflict'; data: WikiData | null }
  /** 편집 차단 회원(403 `PLAYER_FAN_EDIT_BLOCKED`). */
  | { kind: 'blocked' }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

const isStr = (v: unknown, max: number, min = 0): v is string => typeof v === 'string' && v.length >= min && v.length <= max;

function validSections(v: unknown): v is SaveSection[] {
  if (!Array.isArray(v) || v.length > LIMITS.sections) return false;
  return v.every(
    (s) =>
      typeof s === 'object' &&
      s !== null &&
      (s.id === null || isStr(s.id, 100, 1)) &&
      isStr(s.title, LIMITS.title) &&
      Array.isArray(s.paragraphs) &&
      s.paragraphs.length <= LIMITS.paragraphs &&
      s.paragraphs.every(
        (p: unknown) =>
          typeof p === 'object' &&
          p !== null &&
          ((p as { id: unknown }).id === null || isStr((p as { id: unknown }).id, 100, 1)) &&
          isStr((p as { text: unknown }).text, LIMITS.text),
      ),
  );
}

/**
 * 팬 위키 저장. `baseVersion` 은 화면이 조회 때 받은 `version`. 성공하면 **저장 뒤의 위키 + 이력 첫 페이지**를
 * 화면 모델로 돌려준다(새 `version` 포함).
 */
export async function saveWikiAction(
  playerId: number,
  baseVersion: number,
  summary: string,
  sections: SaveSection[],
): Promise<WikiSaveResult> {
  if (!validId(playerId) || !Number.isSafeInteger(baseVersion) || baseVersion < 0) return { kind: 'failed' };
  if (!isStr(summary, LIMITS.summary) || !validSections(sections)) return { kind: 'failed' };
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await savePlayerWiki(playerId, { baseVersion, summary, sections }, { token });
  if (!r.ok) {
    const code = playerFailureCode(r.failure);
    if (code === 'PLAYER_FAN_EDIT_BLOCKED') return { kind: 'blocked' };
    if (code === 'PLAYER_WIKI_CONFLICT' || (r.failure.kind === 'server' && r.failure.statusCode === 409)) {
      const latest = await loadWikiData(playerId, token, new Date());
      return { kind: 'conflict', data: latest.ok ? latest.data : null };
    }
    return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
  }
  // 저장은 됐다. 저장 응답이 저장 뒤의 위키이므로 본문은 다시 받지 않고, 이력만 받는다(이력 요청이 실패하면
  // 빈 이력으로 그린다 — 저장 성공이 실패로 보이면 안 된다).
  const fresh = await loadWikiData(playerId, token, new Date(), r.value);
  return fresh.ok ? { kind: 'ok', data: fresh.data } : { kind: 'failed' };
}

export type WikiInfoRequestResult =
  | { kind: 'ok' }
  /** 같은 항목이 이미 검토 중(409 `PLAYER_INFO_REQUEST_PENDING`). */
  | { kind: 'duplicate' }
  | { kind: 'unauthorized' }
  | { kind: 'failed' };

const httpUrl = (raw: string): boolean => {
  try {
    const u = new URL(raw.trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.') && !/\s/.test(raw.trim());
  } catch {
    return false;
  }
};

/** 기본 정보 수정 신청. 필드는 화면 이름(`realName`…)으로 받아 서버 항목으로 옮긴다. */
export async function requestInfoChangeAction(
  playerId: number,
  field: InfoField,
  proposed: string,
  evidenceUrl: string,
  memo: string,
): Promise<WikiInfoRequestResult> {
  if (!validId(playerId) || !(INFO_FIELDS as readonly unknown[]).includes(field)) return { kind: 'failed' };
  if (!isStr(proposed, LIMITS.proposed, 1) || proposed.trim() === '') return { kind: 'failed' };
  if (!isStr(evidenceUrl, LIMITS.evidence, 1) || !httpUrl(evidenceUrl) || !isStr(memo, LIMITS.memo)) {
    return { kind: 'failed' };
  }
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await requestPlayerInfoChange(
    playerId,
    {
      field: INFO_API_FIELD[field],
      proposedValue: proposed.trim(),
      evidenceUrl: evidenceUrl.trim(),
      memo: memo.trim() === '' ? null : memo.trim(),
    },
    { token },
  );
  if (r.ok) return { kind: 'ok' };
  if (playerFailureCode(r.failure) === 'PLAYER_INFO_REQUEST_PENDING') return { kind: 'duplicate' };
  if (r.failure.kind === 'server' && r.failure.statusCode === 409) return { kind: 'duplicate' };
  return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
}

/** 이력 "더 보기" — `cursor` 다음 페이지. */
export async function loadMoreRevisionsAction(
  playerId: number,
  cursor: number,
): Promise<{ revisions: WikiRevision[]; nextCursor: number | null } | null> {
  if (!validId(playerId) || !validId(cursor)) return null;
  const token = await readAuthToken();
  const r = await fetchPlayerWikiRevisions(playerId, { cursor, size: REVISIONS_MORE }, wikiReadOptions(token));
  if (!r.ok) return null;
  const now = new Date();
  return { revisions: r.value.items.map((x) => toRevision(x, now)), nextCursor: r.value.nextCursor };
}

/** 이력 한 줄을 펼칠 때 바뀐 문단을 받는다. `hidden` 이면 본문이 가려진 수정이다. */
export async function loadRevisionLinesAction(
  playerId: number,
  revisionId: number,
): Promise<{ lines: WikiDiffLine[]; hidden: boolean } | null> {
  if (!validId(playerId) || !validId(revisionId)) return null;
  const token = await readAuthToken();
  const r = await fetchPlayerWikiRevision(playerId, revisionId, wikiReadOptions(token));
  if (!r.ok) return null;
  return { lines: toDiffLines(r.value), hidden: r.value.hidden };
}
