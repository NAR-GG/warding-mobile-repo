import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type FilterChipProps = {
  selected?: boolean;
  variant?: 'chip' | 'menu';
  chevron?: boolean;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>;

function ChevronDown() {
  return (
    <svg className="wd-fchip__chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FilterChip({
  selected = false,
  variant = 'chip',
  chevron = variant === 'menu',
  children,
  type = 'button',
  ...rest
}: FilterChipProps) {
  const menu = variant === 'menu';
  const cls = `wd-fchip${menu ? ' wd-fchip--menu' : ''}${selected ? ' wd-fchip--on' : ''}`;
  return (
    <button
      type={type}
      className={cls}
      {...(menu ? { 'data-wd-menu-trigger': '' } : { 'aria-pressed': selected })}
      {...rest}
    >
      {children}
      {chevron ? <ChevronDown /> : null}
    </button>
  );
}

export function FilterBar({ children, menu }: { children: ReactNode; menu?: ReactNode }) {
  return (
    <div className="wd-fbar">
      <div className="wd-fbar__row">{children}</div>
      {menu}
    </div>
  );
}
