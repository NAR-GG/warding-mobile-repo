'use client';

import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Chip, ChipRow } from 'warding-ui';

type Pane = 'game' | 'solo';

/**
 * 기록 탭의 경기/솔랭 칩. **두 패널을 서버가 모두 그려 넘기고** 이 컴포넌트는 어느 쪽을 보일지만
 * 쥔다 — 칩을 눌러도 서버 왕복이 없다. 기본은 경기(목업 ⑥).
 */
export function RecordChips({ game, solo }: { game: ReactNode; solo: ReactNode }) {
  const t = useTranslations('player');
  const [pane, setPane] = useState<Pane>('game');
  return (
    <>
      <ChipRow role="tablist" aria-label={t('recChipsAria')}>
        {(['game', 'solo'] as const).map((k) => (
          <Chip key={k} role="tab" selected={pane === k} aria-selected={pane === k} onClick={() => setPane(k)}>
            {k === 'game' ? t('recGame') : t('recSolo')}
          </Chip>
        ))}
      </ChipRow>
      <div hidden={pane !== 'game'}>{game}</div>
      <div hidden={pane !== 'solo'}>{solo}</div>
    </>
  );
}
