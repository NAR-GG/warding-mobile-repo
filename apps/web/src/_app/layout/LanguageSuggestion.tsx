'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isInWebView } from '@/shared/bridge';

import { langCookie, SUGGESTION_TEXT, suggestedLocale, type SuggestedLocale } from '../config/langSuggestion';

export function LanguageSuggestion() {
  const pathname = usePathname();
  const [target, setTarget] = useState<SuggestedLocale | null>(null);

  useEffect(() => {
    if (isInWebView()) return;
    setTarget(suggestedLocale(navigator.languages ?? [navigator.language], document.cookie, document.documentElement.lang));
  }, []);

  if (target === null) return null;
  const text = SUGGESTION_TEXT[target];

  return (
    <div className="lang-suggest" role="region" aria-label={text.prompt}>
      <span className="lang-suggest__text">{text.prompt}</span>
      <a
        className="lang-suggest__accept"
        href={`/${target}${pathname === '/' ? '' : pathname}`}
        onClick={(e) => {
          e.preventDefault();
          const { pathname: path, search, hash } = window.location;
          window.location.assign(`/${target}${path === '/' ? '' : path}${search}${hash}`);
        }}
      >
        {text.accept}
      </a>
      <button
        type="button"
        className="lang-suggest__close"
        aria-label={text.dismiss}
        onClick={() => {
          document.cookie = langCookie('ko');
          setTarget(null);
        }}
      >
        ×
      </button>
    </div>
  );
}
