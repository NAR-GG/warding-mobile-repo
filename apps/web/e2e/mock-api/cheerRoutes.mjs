// 선수 페이지 응원 탭의 목 — `GET/POST /api/mobile/players/{id}/cheers`·`cheer-messages(/{id}(/like))`.
//
// 실서버(선수 339)는 응원·한마디가 전부 비어 있어서(2026-12-08) 녹화본으로는 화면을 못 본다. 응답 모양은
// `wiki/references/openapi_spec.json` 을 따르고, 값은 합성이다. 상태가 바뀌는 엔드포인트라 `routes.mjs` 의
// `handle` 이 recorded/ 보다 먼저 이쪽을 부른다. 로그인(`Bearer e2e-token`)이면 `me`·`mine`·`likedByMe` 가 채워진다.
//
// 규칙은 서버 문서와 같게 지킨다: 응원 `count` 1~30, 한마디 1~40자(아니면 400), 로그인 없이 쓰기는 401,
// 남의 글 삭제는 403. 테스트가 `__e2e/requests` 로 본문을 단언한다.
const ME = { memberId: 7, memberName: '이이테스트' };
const NAMED = [
  [30, '도란바라기', 'MKOI전도 선봉 가자!!', 12],
  [29, '탑신병자', '스위스 3승 가즈아', 31],
  [28, '크산테장인', '오늘 폼 미쳤다 진짜', 5],
];

let s;
export function resetCheer() {
  const base = Date.parse('2026-12-08T00:00:00Z');
  const items = [
    ...NAMED.map(([id, name, body, likes], i) => ({ id, memberId: 100 + i, memberName: name, body, likeCount: likes, liked: false, mine: false, at: base - i * 3_600_000 })),
    // 첫 페이지(20개)를 넘기는 분량 — "더 보기" 를 본다.
    ...Array.from({ length: 20 }, (_, i) => ({ id: 27 - i, memberId: 200 + i, memberName: `팬${i + 1}`, body: `응원 메시지 ${i + 1}`, likeCount: 0, liked: false, mine: false, at: base - (i + 3) * 3_600_000 })),
  ];
  s = { total: 1234, mine: 41, nextId: 31, items };
}
resetCheer();

const ok = (body, status = 200) => ({ status, body });
const bad = (status, code) => ({ status, body: { code, message: code } });

function summary(loggedIn) {
  return {
    weekStart: '2026-12-07',
    weekTotal: s.total,
    ranking: [
      { rank: 1, memberId: 100, memberName: '탑신병자', count: 412 },
      { rank: 2, memberId: 101, memberName: '도란바라기', count: 377 },
      { rank: 3, memberId: 102, memberName: '크산테장인', count: 290 },
    ],
    me: loggedIn ? { rank: 18, ...ME, count: s.mine } : null,
  };
}

const view = (m, loggedIn) => ({
  id: m.id,
  memberId: m.memberId,
  memberName: m.memberName,
  memberProfileImageUrl: null,
  body: m.body,
  likeCount: m.likeCount,
  likedByMe: loggedIn && m.liked,
  mine: loggedIn && m.mine,
  createdAt: new Date(m.at).toISOString(),
});

/** @returns {{status:number, body:any}|null} 이 목이 맡는 경로가 아니면 null. */
export function handleCheer({ method, path, query, body, loggedIn }) {
  const m = path.match(/^\/api\/mobile\/players\/(\d+)\/(cheers|cheer-messages)(?:\/(\d+)(\/like)?)?$/);
  if (!m) return null;
  const [, , kind, idStr, like] = m;
  const id = idStr === undefined ? null : Number(idStr);

  if (kind === 'cheers') {
    if (method === 'GET') return ok(summary(loggedIn));
    if (method === 'POST') {
      if (!loggedIn) return bad(401, 'UNAUTHORIZED');
      const n = body?.count;
      if (!Number.isInteger(n) || n < 1 || n > 30) return bad(400, 'BAD_COUNT');
      s.total += n;
      s.mine += n;
      return ok(summary(loggedIn));
    }
    return null;
  }

  // cheer-messages
  if (id === null) {
    if (method === 'GET') {
      const size = Math.min(50, Math.max(1, Number(query.get('size') ?? 20)));
      const cursor = query.get('cursor') === null ? Infinity : Number(query.get('cursor'));
      const rest = s.items.filter((x) => x.id < cursor);
      const page = rest.slice(0, size);
      const next = rest.length > size ? page[page.length - 1].id : null;
      return ok({ total: s.items.length, items: page.map((x) => view(x, loggedIn)), nextCursor: next });
    }
    if (method === 'POST') {
      if (!loggedIn) return bad(401, 'UNAUTHORIZED');
      const text = typeof body?.body === 'string' ? body.body : '';
      if ([...text].length < 1 || [...text].length > 40) return bad(400, 'BAD_BODY');
      if (text === '차단') return bad(403, 'PLAYER_FAN_EDIT_BLOCKED'); // 편집 차단 회원 시나리오.
      const created = { id: s.nextId++, ...ME, body: text, likeCount: 0, liked: false, mine: true, at: Date.parse('2026-12-08T01:00:00Z') };
      s.items.unshift(created);
      return ok({ id: created.id }, 201);
    }
    return null;
  }

  const target = s.items.find((x) => x.id === id);
  if (!loggedIn) return bad(401, 'UNAUTHORIZED');
  if (target === undefined) return bad(404, 'NOT_FOUND');
  if (like !== undefined) {
    if (method === 'PUT' || method === 'DELETE') {
      const want = method === 'PUT';
      if (target.liked !== want) {
        target.liked = want;
        target.likeCount = Math.max(0, target.likeCount + (want ? 1 : -1));
      }
      return ok({ likeCount: target.likeCount });
    }
    return null;
  }
  if (method === 'DELETE') {
    if (!target.mine) return bad(403, 'FORBIDDEN');
    s.items = s.items.filter((x) => x.id !== id);
    return { status: 204, body: undefined };
  }
  return null;
}
