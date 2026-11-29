/** 응원 한마디 최대 길이 — spec 응원 탭 "직접 작성(40자)". */
export const MESSAGE_MAX = 40;

/** 앞뒤 공백을 걷는다. 글자 수는 UTF-16 이 아니라 **사용자가 보는 글자(코드포인트)** 로 센다. */
export function normalizeMessage(raw: string): string {
  return raw.trim();
}

/** 입력값을 [MESSAGE_MAX] 글자(코드포인트)로 자른다 — HTML `maxLength` 는 UTF-16 단위라 이모지를 절반에서 막는다. */
export function clampMessage(raw: string): string {
  const chars = [...raw];
  return chars.length <= MESSAGE_MAX ? raw : chars.slice(0, MESSAGE_MAX).join('');
}

export function messageLength(text: string): number {
  return [...text].length;
}

/** 등록 가능 여부 — 빈 글이나 40자 초과는 안 된다. 개행은 한 줄로 합친다(한마디는 한 줄). */
export function validateMessage(raw: string): { ok: true; text: string } | { ok: false } {
  const text = normalizeMessage(raw.replace(/\s*\n+\s*/g, ' '));
  if (text === '' || messageLength(text) > MESSAGE_MAX) return { ok: false };
  return { ok: true, text };
}

/**
 * 신고한 한마디 id 집합에 [id] 를 더한 새 집합. 신고 규칙(2회 확정 시 차단 등)은 서버 몫이라
 * 클라이언트는 "내가 신고한 것을 가린다" 만 한다.
 */
export function withReported(set: ReadonlySet<string>, id: string): Set<string> {
  return new Set([...set, id]);
}
