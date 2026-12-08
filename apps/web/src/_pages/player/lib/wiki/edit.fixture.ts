import type { WikiSection } from './types';

/**
 * 편집 규칙 테스트용 본문 — 옛 목 데이터(`mock.ts`, 서버 연동으로 삭제)의 섹션을 그대로 옮겼다. 기본 섹션 3개(커리어 5·
 * 플레이스타일 2·에피소드 0 문단)와 지울 수 있는 자유 섹션 1개. 테스트가 `[0]`·`[1]` 같은 자리로 고르므로 순서·개수를 바꾸지 않는다.
 * 호출마다 새 객체를 만들어 테스트끼리 값이 새지 않는다.
 */
const P = (id: string, text: string) => ({ id, text, deleted: false });

export const fixtureSections = (): WikiSection[] => [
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
