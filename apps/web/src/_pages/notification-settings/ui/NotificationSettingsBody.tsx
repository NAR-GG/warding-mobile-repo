'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { QuietHours } from 'warding-api';
import { Switch } from 'warding-ui';

import { WebLink } from '@/shared/web-link';
import { QuietHoursTimeSheet, useQuietHours } from '@/widgets/quiet-hours';

export function NotificationSettingsBody({ initial }: { initial: QuietHours | null }) {
  const t = useTranslations('notificationSettings');
  const tQuiet = useTranslations('mypage');
  const { settings, saving, error, save } = useQuietHours(initial);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);

  return (
    <div className="ns-page">
      {settings === null ? null : (
        <section className="ns-section">
          <h2 className="ns-label">{t('quietSection')}</h2>
          <div className="ns-box">
            <div className="ns-row ns-row--tall">
              <div className="ns-text">
                <span className="ns-title">{tQuiet('quietTitle')}</span>
                <span className="ns-desc">{tQuiet('quietDesc')}</span>
              </div>
              <Switch
                checked={settings.enabled}
                label={tQuiet('quietTitle')}
                onChange={(v) => {
                  if (!saving) void save({ ...settings, enabled: v });
                }}
              />
            </div>
            {settings.enabled ? (
              <>
                <TimeRow label={tQuiet('quietStart')} value={settings.start} disabled={saving} onOpen={() => setPicker('start')} />
                <TimeRow label={tQuiet('quietEnd')} value={settings.end} disabled={saving} onOpen={() => setPicker('end')} />
              </>
            ) : null}
          </div>
          {error === null ? null : (
            <p className="ns-error" role="alert">
              {error}
            </p>
          )}
        </section>
      )}

      <section className="ns-section">
        <h2 className="ns-label">{t('subscriptionSection')}</h2>
        <div className="ns-box">
          <WebLink href="/subscription-settings" className="ns-row ns-row--link">
            <span className="ns-title">{t('manage')}</span>
            <Chevron />
          </WebLink>
          <WebLink href="/my-subscription-setting" className="ns-row ns-row--link">
            <span className="ns-title">{t('detail')}</span>
            <Chevron />
          </WebLink>
        </div>
      </section>

      {settings === null ? null : (
        <QuietHoursTimeSheet
          open={picker !== null}
          title={picker === 'end' ? tQuiet('quietEndTitle') : tQuiet('quietStartTitle')}
          initial={picker === 'end' ? settings.end : settings.start}
          onClose={() => setPicker(null)}
          onSave={(v) => {
            const which = picker;
            setPicker(null);
            if (which === 'start') void save({ ...settings, start: v });
            else if (which === 'end') void save({ ...settings, end: v });
          }}
        />
      )}
    </div>
  );
}

function TimeRow({
  label,
  value,
  disabled,
  onOpen,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations('mypage');
  const [h = '0', m = '0'] = value.split(':');
  const hour = Number(h);
  const text = `${hour < 12 ? t('quietAm') : t('quietPm')} ${hour % 12 === 0 ? 12 : hour % 12}:${m.padStart(2, '0')}`;
  return (
    <button type="button" className="ns-row ns-row--time" disabled={disabled} onClick={onOpen}>
      <span className="ns-title">{label}</span>
      <span className="ns-time">{text}</span>
      <Chevron />
    </button>
  );
}

function Chevron() {
  return <span className="ns-chev" aria-hidden="true" />;
}
