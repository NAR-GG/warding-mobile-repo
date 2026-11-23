'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { WebLink } from '@/shared/ui';

/**
 * 글쓰기 FAB — 네이티브 `_WriteFab` 과 같다. 작성 간격에 걸려 있으면 남은 초를 버튼에 띄우고
 * 잠근다(그라데이션을 걷고 회색). 다 쓰고 등록에서 429 를 받는 것보다 낫다.
 *
 * `nextWritableAt` 은 서버가 게시판별로 재서 실어 준 시각이다(Dart `writeCooldownSeconds`):
 * 남은 초에 1을 더해 올림하고, 매초 다시 센다.
 */
export function WriteFab({ nextWritableAt }: { nextWritableAt: Date | null }) {
  const t = useTranslations('community');
  const [now, setNow] = useState(() => Date.now());

  const until = nextWritableAt?.getTime() ?? null;
  const remaining = until === null ? 0 : Math.max(0, Math.floor((until - now) / 1000) + 1);
  const locked = until !== null && until > now;

  useEffect(() => {
    if (!locked) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [locked]);

  const icon = (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (locked && remaining > 0) {
    return (
      <span className="write-fab write-fab--locked" role="status">
        {icon}
        {t('list.writeCooldown', { seconds: remaining })}
      </span>
    );
  }

  return (
    <WebLink className="write-fab" href="/community/write">
      {icon}
      {t('write')}
    </WebLink>
  );
}
