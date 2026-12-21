'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { QuietHours } from 'warding-api';

import { requestNavigate } from '@/shared/bridge';

import { saveQuietHoursAction } from '../api/actions';
import { attemptQuietSave, guardQuietSave, settleQuietSave } from '../lib/quietHoursSave';

export function useQuietHours(initial: QuietHours | null) {
  const t = useTranslations('mypage');
  const [settings, setSettings] = useState<QuietHours | null>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: QuietHours) {
    if (settings === null) return;
    const guard = guardQuietSave(saving, next);
    if (guard === 'skip') return;
    if (guard === 'sameTime') {
      setError(t('quietSameTime'));
      return;
    }
    const previous = settings;
    setSettings(next);
    setSaving(true);
    setError(null);
    const r = await attemptQuietSave(saveQuietHoursAction, next);
    setSaving(false);
    const settled = settleQuietSave(previous, r);
    setSettings(settled.settings);
    if (settled.login) requestNavigate('login');
    else if (settled.failed) setError(t('quietSaveFailed'));
  }

  return { settings, saving, error, save };
}
