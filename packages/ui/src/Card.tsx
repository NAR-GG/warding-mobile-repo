import type { HTMLAttributes, ReactNode } from 'react';

/**
 * 카드 틀 — Flutter `core/ui/nar_card.dart`(`NarCard`)의 웹 구현.
 * narBgTertiary 배경 + narLine 테두리 + radius 12. 안쪽 여백은 두지 않는다 — 호출부가 준다
 * (행 목록은 행마다 구분선을 두므로 여백 없이 가장자리까지 닿아야 한다).
 *
 * `dashed` 는 "내 제보 · 검토 중" 같이 아직 확정되지 않은 항목용 점선 테두리다.
 */
export type CardProps = {
  as?: 'div' | 'section' | 'li' | 'ul';
  dashed?: boolean;
  /** 안쪽 여백·배치처럼 틀 밖의 것만 덧붙인다(색·테두리·모서리는 이 컴포넌트가 정한다). */
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>;

export function Card({ as: Tag = 'div', dashed = false, className, children, ...rest }: CardProps) {
  return (
    <Tag className={`wd-card${dashed ? ' wd-card--dashed' : ''}${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </Tag>
  );
}
