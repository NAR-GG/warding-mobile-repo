import type {
  DraftParagraph,
  DraftSection,
  WikiDiffLine,
  WikiParagraph,
  WikiSection,
} from './types';

/**
 * 팬 위키 편집의 **순수 규칙** — 화면·네트워크 없이 테스트한다.
 *
 * - 추가·수정·순서는 저장 즉시 반영한다.
 * - **이미 있던** 문단·섹션을 지우면 바로 사라지지 않고 "삭제 검토 중" 으로 남는다.
 *   이번 편집에서 새로 만든 것은 검수할 게 없으니 바로 지운다.
 * - 기본 섹션은 지울 수 없다.
 * - 이미 검토 중인 것(`locked`)은 다시 건드리지 못한다 — 요청이 이미 나갔다.
 * - 기존 문단을 비워서 저장하면 **삭제가 아니라 원래 글을 지킨다**. 비우는 것이 검수를 우회하는 길이 되면 안 된다.
 */

let seq = 0;
/** 편집 화면 안에서만 쓰는 임시 id. 저장 때 서버로는 `null` 로 나간다(`toSaveSections`). */
export const newId = (prefix: string): string => `${prefix}-${Date.now().toString(36)}-${(seq += 1)}`;

export function toDraft(sections: readonly WikiSection[]): DraftSection[] {
  const draft: DraftSection[] = sections.map((s) => ({
    id: s.id,
    title: s.title,
    base: s.base,
    saved: true,
    locked: s.gone,
    remove: false,
    paragraphs: s.paragraphs.map((p) => ({
      id: p.id,
      text: p.text,
      original: p.text,
      saved: true,
      locked: p.deleted,
      remove: false,
    })),
  }));
  // 비어 있는 기본 섹션은 바로 쓸 수 있게 빈 문단 하나를 둔다(비워 두면 저장 때 버려진다).
  for (const s of draft) if (s.base && s.paragraphs.length === 0) s.paragraphs.push(blankParagraph());
  return draft;
}

export const blankParagraph = (): DraftParagraph => ({
  id: newId('p'),
  text: '',
  original: '',
  saved: false,
  locked: false,
  remove: false,
});

export const blankSection = (): DraftSection => ({
  id: newId('s'),
  title: '',
  base: false,
  saved: false,
  locked: false,
  remove: false,
  paragraphs: [blankParagraph()],
});

/** 배열에서 `from` 을 `to` 자리로 옮긴 새 배열. 범위 밖이면 그대로. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

export type ApplyResult = {
  sections: WikiSection[];
  /** 바뀐 것이 없으면 null. */
  revision: { summary: string; added: number; removed: number; pending: boolean; lines: WikiDiffLine[] } | null;
};

/**
 * 임시본을 저장한다. 새 섹션 제목이 비면 `fallbackTitle`, 요약이 비면 `fallbackSummary` 를 쓴다.
 */
export function applyDraft(
  before: readonly WikiSection[],
  draft: readonly DraftSection[],
  options: { summary: string; fallbackTitle: string; fallbackSummary: string },
): ApplyResult {
  const lines: WikiDiffLine[] = [];
  let pending = false;
  let reordered = false;

  const sections: WikiSection[] = [];
  for (const d of draft) {
    // 새로 만든 섹션을 지웠으면 흔적 없이 버린다.
    if (!d.saved && d.remove) continue;
    const paragraphs: WikiParagraph[] = [];
    const savedOrder: string[] = [];
    for (const p of d.paragraphs) {
      const text = p.text.trim();
      if (!p.saved) {
        if (p.remove || text === '') continue;
        paragraphs.push({ id: p.id, text, deleted: false });
        lines.push({ kind: 'add', text });
        continue;
      }
      savedOrder.push(p.id);
      if (p.locked) {
        paragraphs.push({ id: p.id, text: p.original, deleted: true });
        continue;
      }
      if (p.remove) {
        paragraphs.push({ id: p.id, text: p.original, deleted: true });
        lines.push({ kind: 'rm', text: p.original });
        pending = true;
        continue;
      }
      // 비우면 원래 글을 지킨다 — 삭제는 ×(검수)로만 한다.
      const next = text === '' ? p.original : text;
      if (next !== p.original) {
        lines.push({ kind: 'rm', text: p.original }, { kind: 'add', text: next });
      }
      paragraphs.push({ id: p.id, text: next, deleted: false });
    }
    const old = before.find((s) => s.id === d.id);
    if (old !== undefined) {
      const oldOrder = old.paragraphs.map((p) => p.id);
      if (oldOrder.join('|') !== savedOrder.join('|')) reordered = true;
    }
    const gone = d.saved ? d.locked || (!d.base && d.remove) : false;
    if (d.saved && !d.locked && !d.base && d.remove) pending = true;
    const title = d.saved ? d.title : d.title.trim() === '' ? options.fallbackTitle : d.title.trim();
    if (!d.saved) lines.push({ kind: 'add', text: title });
    sections.push({ id: d.id, title, base: d.base, gone, paragraphs });
  }

  const sameSections = JSON.stringify(sections) === JSON.stringify(before);
  const sameLines = lines.length === 0;
  if (sameSections && sameLines && !reordered) return { sections: [...before], revision: null };

  const added = lines.filter((l) => l.kind === 'add').reduce((n, l) => n + l.text.length, 0);
  const removed = lines.filter((l) => l.kind === 'rm').reduce((n, l) => n + l.text.length, 0);
  const summary = options.summary.trim() === '' ? options.fallbackSummary : options.summary.trim();
  return { sections, revision: { summary, added, removed, pending, lines } };
}

/** 저장하지 않은 변경이 있는가 — 닫기 전에 확인을 받을지 가른다. */
export function isDirty(before: readonly WikiSection[], draft: readonly DraftSection[]): boolean {
  return (
    applyDraft(before, draft, { summary: '', fallbackTitle: '', fallbackSummary: '' }).revision !== null
  );
}

/** "아직 아무도 안 썼어요" 로 그릴 섹션인가 — 검토 중이 아닌 문단이 하나도 없다. */
export const isEmptySection = (s: WikiSection): boolean => s.paragraphs.length === 0;

/** 신청서에서 쓰는 근거 링크 검사 — http(s) 주소만 받는다. */
export function isEvidenceUrl(raw: string): boolean {
  const v = raw.trim();
  if (v === '' || /\s/.test(v)) return false;
  try {
    const u = new URL(v);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}
