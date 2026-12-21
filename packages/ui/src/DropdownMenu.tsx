'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export type DropdownMenuItem = { key: string; label: string; icon?: ReactNode };

export type DropdownMenuProps = {
  open: boolean;
  items: readonly DropdownMenuItem[];
  value: string;
  onSelect: (key: string) => void;
  onClose: () => void;
  label?: string;
  className?: string;
};

export function DropdownMenu({ open, items, value, onSelect, onClose, label, className }: DropdownMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (ref.current?.contains(target) || target?.closest('[data-wd-menu-trigger]')) return;
      onClose();
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div ref={ref} className={className ? `wd-menu ${className}` : 'wd-menu'} role="menu" aria-label={label}>
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          role="menuitemradio"
          aria-checked={it.key === value}
          className={`wd-menu__item${it.key === value ? ' wd-menu__item--on' : ''}`}
          onClick={() => onSelect(it.key)}
        >
          {it.icon ? (
            <span className="wd-menu__icon" aria-hidden="true">
              {it.icon}
            </span>
          ) : null}
          <span className="wd-menu__label">{it.label}</span>
        </button>
      ))}
    </div>
  );
}
