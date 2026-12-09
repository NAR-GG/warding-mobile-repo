'use client';

import type { ReactNode } from 'react';

/** 드롭다운 한 항목 — 표시 이름·선택 여부·앞에 둘 아이콘(선택). Dart `NarSelectOption`. */
export type SelectOption = {
  /** 목록에 그릴 이름(화면 문구). */
  name: string;
  /** 눌렀을 때 [onToggle] 로 되돌려 주는 값. */
  key: string;
  selected: boolean;
  /** 이름 앞 아이콘 이미지 경로. 항목 글자색을 따라 칠해진다(`ColorFilter.srcIn`). */
  icon?: string | null;
};

/**
 * 라벨 + 셀렉트 박스 + 펼침 체크박스 드롭다운 — Dart `LabeledField`·`AppSelectBox`·
 * `NarSelectDropdownField`(`core/ui/`)의 웹 구현.
 *
 * - 박스: 높이 45·라운드 10, 왼쪽 요약(없으면 [placeholder]) · 오른쪽 화살표. **요약이 있으면(기본값이
 *   아닌 값이 골라졌으면) 2px 그라데이션 테두리**.
 * - 펼침: 박스 아래 4 간격, 최대 5칸 높이(넘치면 안에서 스크롤), 선택된 항목은 빨강 25% 배경 + 체크 + 흰 글자.
 * - 한 번에 하나만 열리는 것은 호출부가 [isOpen] 으로 정한다.
 */
export function SelectDropdownField({
  label,
  placeholder,
  summary,
  options,
  isOpen,
  onTapBox,
  onToggle,
}: {
  label: string;
  placeholder: string;
  summary: string | null;
  options: readonly SelectOption[];
  isOpen: boolean;
  onTapBox: () => void;
  onToggle: (key: string) => void;
}): ReactNode {
  const selected = summary !== null;
  return (
    <div className="nsf">
      <span className="nsf__label">{label}</span>
      <button
        type="button"
        className={`nsf__box${selected ? ' nsf__box--selected' : ''}`}
        aria-expanded={isOpen}
        onClick={onTapBox}
      >
        <span className="nsf__boxin">
          <span className="nsf__text">{summary ?? placeholder}</span>
          <span className={`nsf__chev${isOpen ? ' nsf__chev--open' : ''}`} aria-hidden="true" />
        </span>
      </button>
      {isOpen ? (
        <ul className="nsf__list" aria-label={label}>
          {options.map((o) => (
            <li key={o.key}>
              <button
                type="button"
                aria-pressed={o.selected}
                className={`nsf__item${o.selected ? ' nsf__item--on' : ''}`}
                onClick={() => onToggle(o.key)}
              >
                {o.icon ? (
                  <span
                    className="nsf__lead"
                    style={{ ['--icon' as string]: `url(${o.icon})` }}
                    aria-hidden="true"
                  />
                ) : null}
                {o.selected ? <span className="nsf__check" aria-hidden="true" /> : null}
                <span className="nsf__name">{o.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
