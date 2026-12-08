// 선수 페이지 위키(`/api/mobile/players/{id}/wiki`·`/info-requests`·`/wiki/revisions`)의 상태 있는 목.
//
// 실서버(선수 339)는 위키·이력이 비어 있어(2026-12-08 실측) 녹화본으로는 문단·이력·페이지네이션을 못 탄다 —
// 그래서 스펙(`wiki/references/openapi_spec.json`)대로 만든 합성 응답이다. 서버 동작을 단순화했다:
//   - PUT: `baseVersion` 이 다르면 409 `PLAYER_WIKI_CONFLICT`, 차단 회원은 403 `PLAYER_FAN_EDIT_BLOCKED`, 기본 섹션이
//     빠지면 400. 추가·수정·순서는 바로 반영, **빠진 문단·자유 섹션은 삭제 검토 중(pendingDelete)으로 남긴다.**
//   - info-requests: 근거 링크 http(s) 필수, 같은 항목이 검토 중이면 409 `PLAYER_INFO_REQUEST_PENDING`.
//   - 이력: 18건(최신순), 첫 페이지 크기는 요청 `size`, `nextCursor` 는 이 목이 정한 값(마지막 항목 id).
// 이력 `status` 값 목록이 스펙에 없어 되돌려짐은 `REVERTED` 로 합성했다(웹 `isReverted` 와 짝).

const iso = (minAgo) => new Date(Date.now() - minAgo * 60_000).toISOString();

const P = (id, text, pendingDelete = false) => ({ id, text, pendingDelete });

function seed() {
  const sections = [
    {
      id: 'career',
      title: '커리어',
      basic: true,
      pendingDelete: false,
      paragraphs: [P('c1', '2025 – T1'), P('c2', '2023 – 2024 한화생명e스포츠'), P('c3', '2022 Gen.G')],
    },
    {
      id: 'playstyle',
      title: '플레이스타일',
      basic: true,
      pendingDelete: false,
      paragraphs: [
        P('s1', '탱커와 브루저를 고루 다룬다. 크산테·레넥톤 비중이 높다.'),
        P('s2', '한타에서는 이니시 각을 먼저 보는 편이다.'),
      ],
    },
    { id: 'episode', title: '에피소드', basic: true, pendingDelete: false, paragraphs: [] },
    {
      id: 'nick',
      title: '닉네임 유래',
      basic: false,
      pendingDelete: false,
      paragraphs: [P('n1', "게임 시작 아이템 '도란의 검·방패·반지'에서 따왔다.")],
    },
  ];
  const names = ['위키요정', '정글차이', '도란팬', '서폿러버', '탑라이너'];
  const revisions = Array.from({ length: 18 }, (_, i) => {
    const id = 18 - i;
    return {
      id,
      memberId: 100 + id,
      memberName: names[id % names.length],
      kind: 'EDIT',
      summary: '내용 수정',
      sectionTitles: ['커리어'],
      addedChars: 10 + id,
      removedChars: 0,
      pendingDeletes: 0,
      status: 'ACTIVE',
      reportedByMe: false,
      createdAt: iso(60 * 24 * (id <= 15 ? 18 - id + 1 : 1)),
    };
  });
  const set = (id, patch) => Object.assign(revisions.find((r) => r.id === id), patch);
  set(18, { memberName: '탑신병자', summary: '한타 서술 구체화', sectionTitles: ['플레이스타일'], addedChars: 42, removedChars: 18, pendingDeletes: 1, createdAt: iso(120) });
  set(17, { memberName: '도란바라기', summary: '섹션 추가', sectionTitles: ['닉네임 유래'], addedChars: 56, createdAt: iso(60 * 24) });
  set(16, { memberName: '크산테장인', summary: '2021~2024 소속 추가', addedChars: 38, createdAt: iso(60 * 24 * 3) });
  set(15, { memberName: 'ㅇㅇ123', summary: '신고 확정으로 되돌림', sectionTitles: ['플레이스타일'], addedChars: 0, removedChars: 120, status: 'REVERTED', createdAt: iso(60 * 24 * 5) });
  // 상세(before/after) — 18 번만 문단 단위로 의미 있게 만든다. 나머지는 같은 본문(변화 없음).
  const details = new Map();
  details.set(18, {
    revisionId: 18,
    hidden: false,
    before: [{ id: 'playstyle', title: '플레이스타일', basic: true, pendingDelete: false, paragraphs: [P('s2', '한타에서 앞라인을 선다.')] }],
    after: [{ id: 'playstyle', title: '플레이스타일', basic: true, pendingDelete: false, paragraphs: [P('s2', '한타에서는 이니시 각을 먼저 보는 편이다.')] }],
  });
  details.set(15, { revisionId: 15, hidden: true, before: [], after: [] });
  return {
    version: 0,
    blocked: false,
    info: { realName: '최현준', birthDate: '2000-07-22', nationality: '대한민국', birthplace: null, teamName: 'T1', role: 'Top' },
    pendingInfo: new Set(['BIRTH_DATE']),
    sections,
    revisions,
    details,
    nextId: 1,
  };
}

let wiki = seed();
export function resetWiki() {
  wiki = seed();
}

/**
 * 테스트가 서버 쪽 상태를 바꾼다 — `POST /__e2e/wiki`.
 * `bump`: 다른 사람이 먼저 저장한 것처럼 version 을 올리고 문단 하나를 추가한다(409 재현).
 * `blocked`: 편집 차단. `pendingInfo`: 검토 중인 신청 항목 배열.
 */
export function patchWiki(patch) {
  if (patch.blocked !== undefined) wiki.blocked = Boolean(patch.blocked);
  if (Array.isArray(patch.pendingInfo)) wiki.pendingInfo = new Set(patch.pendingInfo);
  if (patch.bump) {
    wiki.version += 1;
    wiki.sections.find((s) => s.id === 'episode').paragraphs.push(P(`o${wiki.nextId++}`, '다른 사람이 쓴 문단'));
    wiki.revisions.unshift({
      id: wiki.revisions[0].id + 1,
      memberId: 999,
      memberName: '먼저저장',
      kind: 'EDIT',
      summary: '에피소드 추가',
      sectionTitles: ['에피소드'],
      addedChars: 10,
      removedChars: 0,
      pendingDeletes: 0,
      status: 'ACTIVE',
      reportedByMe: false,
      createdAt: iso(1),
    });
  }
}

const unauthorized = { status: 401, body: { message: 'unauthorized' } };
const ok = (body, status = 200) => ({ status, body });
const err = (status, code) => ({ status, body: { code, message: code } });

const response = (playerId) => ({
  playerId,
  info: wiki.info,
  pendingInfoFields: [...wiki.pendingInfo],
  version: wiki.version,
  sections: wiki.sections,
  revisionCount: wiki.revisions.length,
  editBlocked: wiki.blocked,
});

const clone = (v) => JSON.parse(JSON.stringify(v));

/** @returns 이 목이 맡는 경로가 아니면 null. */
export function handleWiki({ method, path, query, body, loggedIn }) {
  const m = path.match(/^\/mobile\/players\/(\d+)\/(wiki|info-requests)(\/revisions(?:\/(\d+))?)?$/);
  if (!m) return null;
  const playerId = Number(m[1]);

  if (m[2] === 'info-requests') {
    if (method !== 'POST') return null;
    if (!loggedIn) return unauthorized;
    const fields = ['REAL_NAME', 'BIRTH_DATE', 'NATIONALITY', 'BIRTHPLACE', 'TEAM'];
    if (!fields.includes(body?.field) || !body?.proposedValue || !/^https?:\/\//.test(body?.evidenceUrl ?? '')) {
      return err(400, 'BAD_REQUEST');
    }
    if (wiki.pendingInfo.has(body.field)) return err(409, 'PLAYER_INFO_REQUEST_PENDING');
    wiki.pendingInfo.add(body.field);
    return { status: 201, body: undefined };
  }

  // 이력
  if (m[3]) {
    if (method !== 'GET') return null;
    if (m[4]) {
      const d = wiki.details.get(Number(m[4]));
      if (d) return ok(clone(d));
      return ok({ revisionId: Number(m[4]), hidden: false, before: clone(wiki.sections), after: clone(wiki.sections) });
    }
    const size = Math.min(50, Math.max(1, Number(query.get('size') ?? 20)));
    const cursor = query.get('cursor') === null ? Infinity : Number(query.get('cursor'));
    const rest = wiki.revisions.filter((r) => r.id < cursor);
    const items = rest.slice(0, size);
    const nextCursor = rest.length > size ? items[items.length - 1].id : null;
    return ok({ items: clone(items), nextCursor });
  }

  if (method === 'GET') return ok(response(playerId));

  if (method === 'PUT') {
    if (!loggedIn) return unauthorized;
    if (wiki.blocked) return err(403, 'PLAYER_FAN_EDIT_BLOCKED');
    if (body?.baseVersion !== wiki.version) return err(409, 'PLAYER_WIKI_CONFLICT');
    const input = Array.isArray(body.sections) ? body.sections : [];
    for (const base of ['career', 'playstyle', 'episode']) {
      if (!input.some((s) => s.id === base)) return err(400, 'BAD_REQUEST');
    }
    const next = [];
    for (const s of input) {
      const old = s.id === null ? undefined : wiki.sections.find((x) => x.id === s.id);
      const paragraphs = (s.paragraphs ?? []).map((p) => {
        const oldP = old?.paragraphs.find((x) => x.id === p.id);
        return P(oldP ? oldP.id : `n${wiki.nextId++}`, p.text);
      });
      // 빠진 기존 문단은 삭제 검토 중으로 남긴다.
      for (const op of old?.paragraphs ?? []) if (!paragraphs.some((p) => p.id === op.id)) paragraphs.push({ ...op, pendingDelete: true });
      next.push({ id: old ? old.id : `u${wiki.nextId++}`, title: s.title, basic: old?.basic ?? false, pendingDelete: false, paragraphs });
    }
    // 빠진 자유 섹션은 삭제 검토 중으로 남긴다.
    for (const os of wiki.sections) if (!os.basic && !next.some((s) => s.id === os.id)) next.push({ ...os, pendingDelete: true });
    wiki.sections = next;
    wiki.version += 1;
    wiki.revisions.unshift({
      id: wiki.revisions[0].id + 1,
      memberId: 7,
      memberName: '이이테스트',
      kind: 'EDIT',
      summary: body.summary ?? '',
      sectionTitles: [],
      addedChars: 1,
      removedChars: 0,
      pendingDeletes: next.reduce((n, s) => n + s.paragraphs.filter((p) => p.pendingDelete).length, 0),
      status: 'ACTIVE',
      reportedByMe: false,
      createdAt: iso(0),
    });
    return ok(response(playerId));
  }
  return null;
}
