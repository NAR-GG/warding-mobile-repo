import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/**
 * 선택 칩 — Flutter `core/ui/nar_chip.dart`(`NarChip`)의 웹 구현. pill, 높이 34.
 *
 * 마이페이지·필터 시트·홈 탭 줄이 각자 같은 치수(`mp-chip`·`sf-chip`·`hm-chiptab`)로 따로
 * 그려 온 모양이다. 새 화면은 이것을 쓴다(기존 화면은 손대지 않았다 — 모양이 같아 나중에 옮길 수 있다).
 * 선택 상태는 `selected` 로 받아 `aria-pressed` 로 노출한다. 라디오·탭처럼 다른 의미가 필요하면
 * `role`/`aria-checked`/`aria-selected` 를 그대로 넘긴다.
 */
export type ChipProps = {
  selected: boolean;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>;

export function Chip({ selected, children, type = 'button', ...rest }: ChipProps) {
  const role = rest.role;
  // role 이 없으면 토글 버튼이라 aria-pressed, 있으면 호출부가 그 role 의 속성을 넘긴다.
  const pressed = role === undefined ? { 'aria-pressed': selected } : {};
  return (
    <button type={type} className={`wd-chip${selected ? ' wd-chip--on' : ''}`} {...pressed} {...rest}>
      {children}
    </button>
  );
}

/** 칩 줄 — 가로 스크롤(기본) 또는 줄바꿈(`wrap`). 좌우 여백은 두지 않는다(부모 거터를 따른다). */
export function ChipRow({
  wrap = false,
  children,
  ...rest
}: { wrap?: boolean; children: ReactNode } & Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'children'>) {
  return (
    <div className={`wd-chip-row${wrap ? ' wd-chip-row--wrap' : ''}`} {...rest}>
      {children}
    </div>
  );
}
