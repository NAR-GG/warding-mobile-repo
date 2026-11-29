import type { WikiRevision, WikiSection, WikiData } from './types';
import type { WikiSource, WikiWriter } from './source';

/**
 * 팬 위키 목 구현 — **백엔드 설계 전 — 서버 연동 시 이 소스만 교체한다.**
 *
 * 값은 모두 warding-docs 목업의 예시 데이터다(닉네임 '탑신병자' 등). 같은 예시를 모든 선수가
 * 보므로 실제 선수 정보로 읽히면 안 된다 — 서버가 생기면 선수별 값이 들어온다.
 * 기본 정보 중 소속만 실데이터(호출하는 쪽이 넘긴다)이고, 나머지는 서버에 값이 없다.
 */

const P = (id: string, text: string) => ({ id, text, deleted: false });

const sections = (): WikiSection[] => [
  {
    id: 'career',
    title: '커리어',
    base: true,
    gone: false,
    paragraphs: [
      P('c1', '2025 – T1'),
      P('c2', '2023 – 2024 한화생명e스포츠'),
      P('c3', '2022 Gen.G'),
      P('c4', '2021 DRX'),
      P('c5', '2019 – 2020 Griffin · 데뷔'),
    ],
  },
  {
    id: 'style',
    title: '플레이스타일',
    base: true,
    gone: false,
    paragraphs: [
      P('s1', '탱커와 브루저를 고루 다룬다. 크산테·레넥톤 비중이 높다.'),
      P('s2', '한타에서는 이니시 각을 먼저 보는 편이다.'),
    ],
  },
  { id: 'episode', title: '에피소드', base: true, gone: false, paragraphs: [] },
  {
    id: 'nick',
    title: '닉네임 유래',
    base: false,
    gone: false,
    paragraphs: [P('n1', "게임 시작 아이템 '도란의 검·방패·반지'에서 따왔다.")],
  },
];

const revisions = (): WikiRevision[] => [
  {
    id: 'r1',
    nick: '탑신병자',
    minutesAgo: 120,
    summary: '플레이스타일 · 한타 서술 구체화',
    added: 42,
    removed: 18,
    pending: true,
    reverted: false,
    mine: false,
    lines: [
      { kind: 'rm', text: '한타에서 앞라인을 선다.' },
      { kind: 'add', text: '한타에서는 이니시 각을 먼저 보는 편이다.' },
    ],
  },
  {
    id: 'r2',
    nick: '도란바라기',
    minutesAgo: 60 * 24,
    summary: '닉네임 유래 · 섹션 추가',
    added: 56,
    removed: 0,
    pending: false,
    reverted: false,
    mine: false,
    lines: [{ kind: 'add', text: "게임 시작 아이템 '도란의 검·방패·반지'에서 따왔다." }],
  },
  {
    id: 'r3',
    nick: '크산테장인',
    minutesAgo: 60 * 24 * 3,
    summary: '커리어 · 2021~2024 소속 추가',
    added: 38,
    removed: 0,
    pending: false,
    reverted: false,
    mine: false,
    lines: [
      { kind: 'add', text: '2023 – 2024 한화생명e스포츠' },
      { kind: 'add', text: '2022 Gen.G' },
      { kind: 'add', text: '2021 DRX' },
    ],
  },
  {
    id: 'r4',
    nick: 'ㅇㅇ123',
    minutesAgo: 60 * 24 * 5,
    summary: '플레이스타일 · 신고 확정으로 되돌림',
    added: 0,
    removed: 120,
    pending: false,
    reverted: true,
    mine: false,
    lines: [],
  },
];

/** 4개가 먼저 보이고 이전 이력 14개는 "더 보기" 로 나온다 — 합계 18(목업과 같다). */
const OLDER_COUNT = 14;

export const mockWikiSource: WikiSource = {
  async load(_playerId, context) {
    const data: WikiData = {
      info: [
        { field: 'realName', value: '최현준', pending: false },
        { field: 'birth', value: '2000.07.22', pending: true },
        { field: 'nationality', value: '대한민국', pending: false },
        { field: 'hometown', value: null, pending: false },
        { field: 'team', value: context.team, pending: false },
      ],
      sections: sections(),
      revisions: revisions(),
      revisionTotal: 4 + OLDER_COUNT,
      lastEdit: { nick: '탑신병자', minutesAgo: 120 },
      editBlocked: false,
    };
    return data;
  },
};

/** 이전 이력 — 눌러야 만들어진다(예시). */
export function mockOlderRevisions(offset: number, count: number): WikiRevision[] {
  return Array.from({ length: Math.max(0, Math.min(count, OLDER_COUNT - offset)) }, (_, i) => {
    const n = offset + i;
    return {
      id: `old-${n}`,
      nick: ['위키요정', '정글차이', '도란팬', '서폿러버', '탑라이너'][n % 5] as string,
      minutesAgo: 60 * 24 * (7 + n * 3),
      summary: ['커리어 · 문장 다듬음', '플레이스타일 · 오타 수정', '에피소드 · 내용 추가'][n % 3] as string,
      added: 10 + n * 3,
      removed: n % 3 === 0 ? 4 : 0,
      pending: false,
      reverted: false,
      mine: false,
      lines: [],
    };
  });
}

/** 쓰기 경계의 로컬 구현 — 서버로 보내지 않는다(위 주석 참고). */
export const localWikiWriter: WikiWriter = {
  async saveEdit() {},
  async requestInfoChange() {},
  async reportRevision() {},
};
