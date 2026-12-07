'use client';

import { useTranslations } from 'next-intl';

import { Switch } from '@/shared/ui';

import {
  MAX_POLL_OPTIONS,
  MIN_POLL_OPTIONS,
  POLL_OPTION_MAX,
  POLL_QUESTION_MAX,
  type PollDraft,
} from '../lib/blocks';

/**
 * 투표 작성 블록 — Flutter `post_poll_composer.dart`.
 *
 * 질문 1개 + 선택지 2~4개 + 복수 선택·결과 공개 스위치. 우상단 ✕ 로 통째로
 * 접는다. 마감은 서버가 지원하지만 v1 작성 UI 는 뺐다(Dart 도 같다).
 */
export function PollComposer({
  poll,
  onChange,
  onClose,
}: {
  poll: PollDraft;
  onChange: (next: PollDraft) => void;
  onClose: () => void;
}) {
  const t = useTranslations('communityWrite');

  const setOption = (i: number, value: string) =>
    onChange({ ...poll, options: poll.options.map((o, j) => (j === i ? value : o)) });

  return (
    <div className="poll-composer">
      <div className="poll-composer__head">
        <PollIcon className="poll-composer__head-icon" />
        <span className="poll-composer__title">{t('pollLabel')}</span>
        <button
          type="button"
          className="poll-composer__close"
          onClick={onClose}
          aria-label={t('pollClose')}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <input
        className="poll-composer__field poll-composer__field--question"
        value={poll.question}
        maxLength={POLL_QUESTION_MAX}
        placeholder={t('pollQuestionHint')}
        onChange={(e) => onChange({ ...poll, question: e.target.value })}
      />

      {poll.options.map((option, i) => (
        // 선택지는 순서가 곧 정체성이다(고유 id 가 없다). 삭제 때 입력이
        // 한 칸씩 밀려 보이지 않도록 값은 상위 상태에서만 들고 있다.
        <div key={i} className="poll-composer__option">
          <input
            className="poll-composer__field"
            value={option}
            maxLength={POLL_OPTION_MAX}
            placeholder={`${t('pollOptionHint')} ${i + 1}`}
            onChange={(e) => setOption(i, e.target.value)}
          />
          {poll.options.length > MIN_POLL_OPTIONS ? (
            <button
              type="button"
              className="poll-composer__remove"
              aria-label={t('pollRemoveOption')}
              onClick={() =>
                onChange({ ...poll, options: poll.options.filter((_, j) => j !== i) })
              }
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 12h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      ))}

      {poll.options.length < MAX_POLL_OPTIONS ? (
        <button
          type="button"
          className="poll-composer__add"
          onClick={() => onChange({ ...poll, options: [...poll.options, ''] })}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {t('pollAddOption')}
        </button>
      ) : null}

      <div className="poll-composer__switches">
        <SwitchRow
          label={t('pollAllowMultiple')}
          checked={poll.allowMultiple}
          onChange={(v) => onChange({ ...poll, allowMultiple: v })}
        />
        <SwitchRow
          label={t('pollAlwaysShowResults')}
          checked={poll.alwaysShowResults}
          onChange={(v) => onChange({ ...poll, alwaysShowResults: v })}
        />
      </div>
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="poll-composer__switch-row">
      <span>{label}</span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/** Material `poll_outlined` 와 같은 계열 — 둥근 사각형 안의 막대 3개. */
export function PollIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 17v-5M12 17V7M16 17v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
