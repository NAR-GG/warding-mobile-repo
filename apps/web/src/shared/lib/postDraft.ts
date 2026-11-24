/**
 * 글쓰기 임시저장 — 네이티브 `CommunityDraftRepository` 와 같은 모양(여러 개 보관).
 *
 * **여러 건을 배열로 둔다.** 네이티브는 기기 로컬 저장소(SecureStorage)에 JSON 배열 하나로 최대 20건을
 * 쌓고, 같은 드래프트를 다시 저장하면 그 자리를 지우고 맨 앞으로 올린다(upsert). 웹도 똑같다.
 * 상한을 넘으면 가장 오래된 것부터 버린다.
 *
 * **이미지는 URL 만 담는다.** 사진은 고르는 즉시 Cloudinary 에 올라가므로 드래프트는 순수 문자열
 * JSON 이 된다 — localStorage 로 충분하고 IndexedDB·Blob·쿼터 문제를 통째로 피한다. 덤으로 네이티브의
 * 약점이 사라진다: Dart 드래프트는 기기 로컬 파일 경로를 저장해서 복원할 때 파일이 사라졌으면 사진을
 * 조용히 건너뛴다. URL 은 그럴 일이 없다.
 *
 * **스스로 지우지 않는다.** 이전에는 7일 넘은 것을 읽을 때 버렸지만 네이티브에는 만료가 없다. 브라우저(Safari
 * 의 7일 규칙 등)가 지우는 것은 막을 수 없는 차이로 남지만, 앱이 먼저 지우지는 않는다. 서버 드래프트는
 * 백엔드에 해당 API 가 없다(경로 144개 중 `draft` 0건, 실측 2026-11-20).
 */

const KEY = 'warding:community:drafts';
/** 예전 단일 드래프트 키 — 읽을 때 한 번 목록으로 옮기고 지운다. */
const LEGACY_KEY = 'warding:community:draft';

/** 개수 상한(Dart `CommunityDraftRepository.maxDrafts`). 초과분은 가장 오래된 것부터 버린다. */
export const MAX_DRAFTS = 20;

export type PostDraft = {
  /** 목록 안 식별자. */
  id: number;
  /** 글 수정 중 저장한 드래프트면 대상 글 id(Dart `editPostId`). */
  editPostId?: number;
  title: string;
  body: string;
  /** 이미 업로드된 사진의 `secure_url`. 로컬 경로가 아니다. */
  imageUrls: string[];
  /**
   * 투표 작성 상태(JSON 문자열). 없으면 투표 없는 글이다. shared 가 글쓰기의
   * 투표 타입을 알 필요가 없어 문자열로 둔다 — 해석은 화면이 한다.
   */
  poll?: string;
  /** 저장 시각(epoch ms). */
  savedAt: number;
};

/** 저장 요청 — `id` 가 있으면 그 드래프트를 덮어쓴다(같은 글을 다시 임시저장). */
export type PostDraftInput = Omit<PostDraft, 'id' | 'savedAt'> & { id?: number };

function parse(raw: unknown): PostDraft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const d = raw as Partial<PostDraft>;
  if (typeof d.savedAt !== 'number' || typeof d.id !== 'number') return null;
  return {
    id: d.id,
    ...(typeof d.editPostId === 'number' ? { editPostId: d.editPostId } : {}),
    title: typeof d.title === 'string' ? d.title : '',
    body: typeof d.body === 'string' ? d.body : '',
    imageUrls: Array.isArray(d.imageUrls) ? d.imageUrls.filter((u): u is string => typeof u === 'string') : [],
    ...(typeof d.poll === 'string' ? { poll: d.poll } : {}),
    savedAt: d.savedAt,
  };
}

function write(list: PostDraft[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 쿼터 초과·프라이빗 모드 등. 저장 실패로 글쓰기를 막지는 않는다.
  }
}

/** 저장된 드래프트 전체(최근 저장 순). 없거나 깨졌으면 빈 배열. */
export function loadDrafts(): PostDraft[] {
  if (typeof localStorage === 'undefined') return [];

  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(parse).filter((d): d is PostDraft => d !== null);
    }

    // 예전 단일 키를 목록으로 옮긴다.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy === null) return [];
    localStorage.removeItem(LEGACY_KEY);
    const old = JSON.parse(legacy) as Partial<PostDraft>;
    if (typeof old.savedAt !== 'number') return [];
    const migrated = parse({ ...old, id: old.savedAt });
    if (migrated === null) return [];
    write([migrated]);
    return [migrated];
  } catch {
    // 깨진 값은 지우고 없는 것으로 본다 — 매번 같은 에러를 만나지 않게.
    try {
      localStorage.removeItem(KEY);
    } catch {
      // 지우기 실패도 무시한다.
    }
    return [];
  }
}

/**
 * 저장한다(upsert). `id` 가 없으면 새로 채번해 맨 앞에 추가하고, 있으면 기존 자리를 지우고 맨 앞으로
 * 올린다. 저장된 드래프트를 돌려준다.
 */
export function saveDraft(input: PostDraftInput): PostDraft {
  const saved: PostDraft = { ...input, id: input.id ?? Date.now(), savedAt: Date.now() };
  if (typeof localStorage === 'undefined') return saved;

  const list = loadDrafts().filter((d) => d.id !== saved.id);
  list.unshift(saved);
  while (list.length > MAX_DRAFTS) list.pop();
  write(list);
  return saved;
}

/** 한 건을 지운다. */
export function deleteDraft(id: number): void {
  if (typeof localStorage === 'undefined') return;
  write(loadDrafts().filter((d) => d.id !== id));
}
