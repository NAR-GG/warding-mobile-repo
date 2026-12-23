import './landing.css';

import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { ANDROID_URL, IOS_URL } from '@/shared/lib/storeLinks';

import { LANDING_JSON_LD } from '../config/jsonLd';
import { Pager } from './Pager';


type Feature = {
  id: string;
  label: string;
  tone: 'light' | 'lilac' | 'violet';
  title: [string, string];
  lines: string[];
  note?: string;
  stage: ReactNode;
  flip?: boolean;
};

function Shot({ src, alt, width, height, className = '' }: { src: string; alt: string; width: number; height: number; className?: string }) {
  return <img className={`lp-bare ${className}`} src={src} alt={alt} decoding="async" loading="lazy" width={width} height={height} />;
}

type Translate = Awaited<ReturnType<typeof getTranslations<'landing'>>>;

const lines = (t: Translate, id: string) => [t(`feature.${id}.line1`), t(`feature.${id}.line2`)];
const title = (t: Translate, id: string): [string, string] => [t(`feature.${id}.title1`), t(`feature.${id}.title2`)];

function buildFeatures(t: Translate): Feature[] {
  return [
    {
      id: 'subscribe',
      label: t('feature.subscribe.label'),
      tone: 'light',
      title: title(t, 'subscribe'),
      lines: lines(t, 'subscribe'),
      stage: (
        <div className="lp-combo">
          <Shot src="/landing/guide-2.png" width={780} height={1317} alt={t('feature.subscribe.alt1')} className="lp-bare--crop" />
          <Shot src="/landing/guide-4.png" width={747} height={876} alt={t('feature.subscribe.alt2')} className="lp-over lp-over--right" />
        </div>
      ),
    },
    {
      id: 'mypage',
      label: t('feature.mypage.label'),
      tone: 'violet',
      title: title(t, 'mypage'),
      lines: lines(t, 'mypage'),
      stage: (
        <div className="lp-combo">
          <Shot src="/landing/guide-3.png" width={780} height={1317} alt={t('feature.mypage.alt1')} className="lp-bare--crop" />
          <Shot src="/landing/guide-4-2.png" width={855} height={384} alt={t('feature.mypage.alt2')} className="lp-over lp-over--left" />
        </div>
      ),
      flip: true,
    },
    {
      id: 'custom',
      label: t('feature.custom.label'),
      tone: 'lilac',
      title: title(t, 'custom'),
      lines: lines(t, 'custom'),
      stage: (
        <div className="lp-cards">
          <Shot src="/landing/guide-5.png" width={916} height={204} alt={t('feature.custom.alt1')} />
          <Shot src="/landing/guide-5-2.png" width={876} height={204} alt={t('feature.custom.alt2')} />
          <Shot src="/landing/guide-5-3.png" width={876} height={369} alt={t('feature.custom.alt3')} />
        </div>
      ),
    },
    {
      id: 'widget',
      label: t('feature.widget.label'),
      tone: 'light',
      title: title(t, 'widget'),
      lines: lines(t, 'widget'),
      note: t('feature.widget.note'),
      stage: <Shot src="/landing/guide-6.png" width={774} height={1661} alt={t('feature.widget.alt')} />,
      flip: true,
    },
  ];
}

function StoreButtons({ t, dark }: { t: Translate; dark?: boolean }) {
  return (
    <div className={dark ? 'lp-stores lp-stores--dark' : 'lp-stores'}>
      <a className="lp-store" href={IOS_URL} target="_blank" rel="noreferrer" aria-label={t('store.ios')}>
        <img src="/landing/appstore.png" alt="" width={114} height={26} />
      </a>
      <a className="lp-store" href={ANDROID_URL} target="_blank" rel="noreferrer" aria-label={t('store.android')}>
        <img src="/landing/playstore.png" alt="" width={114} height={27} />
      </a>
    </div>
  );
}

export async function LandingPage() {
  const t = await getTranslations('landing');
  const features = buildFeatures(t);
  const navLabels = [t('nav.download'), t('nav.brand'), ...features.map((f) => f.label), t('nav.start')];
  return (
    <main className="lp" data-tone="dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: LANDING_JSON_LD }} />
      <link rel="preload" as="image" href="/landing/hero.webp" type="image/webp" fetchPriority="high" />
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
      />

      <header className="lp-head">
        <img src="/landing/warding.svg" alt="Warding" height={22} />
        <div className="lp-head__links">
          <a className="lp-head__cta" href="/ads">
            {t('head.ads')}
          </a>
          <a className="lp-head__cta" href="#download">
            {t('head.download')}
          </a>
        </div>
      </header>

      <Pager labels={navLabels} />

      <div className="lp-track">
      <section className="lp-sec lp-sec--hero is-in" id="top" data-tone="dark">
        <div className="lp-wrap">
          <div className="lp-copy">
            <h1 className="lp-hero-title">
              <span>{t('hero.title1')}</span>
              <span>{t('hero.title2')}</span>
            </h1>
            <p className="lp-hero-sub">
              {t('hero.sub1')}
              <br />
              {t('hero.sub2')}
            </p>
            <StoreButtons t={t} />
          </div>
        </div>
        <span className="lp-scroll" aria-hidden />
      </section>

      <section className="lp-sec lp-sec--slogan" id="slogan" data-tone="light">
        <div className="lp-wrap lp-wrap--center">
          <h2 className="lp-display">
            <span className="lp-rise">{t('slogan.title1')}</span>
            <span className="lp-rise">{t('slogan.title2')}</span>
          </h2>
          <p className="lp-body lp-rise">{t('slogan.body')}</p>
        </div>
      </section>

      {features.map((f) => (
        <section key={f.id} className={`lp-sec lp-sec--${f.tone}`} id={f.id} data-tone={f.tone === 'violet' ? 'dark' : 'light'}>
          <div className={f.flip ? 'lp-wrap lp-wrap--flip' : 'lp-wrap'}>
            <div className="lp-copy">
              <span className="lp-tag lp-rise">{f.label}</span>
              <h2 className="lp-display">
                <span className="lp-rise">{f.title[0]}</span>
                <span className="lp-rise">{f.title[1]}</span>
              </h2>
              <p className="lp-body lp-rise">
                {f.lines.map((line, i) => (
                  <span key={line}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
              {f.note && <p className="lp-note lp-rise">{f.note}</p>}
            </div>
            <div className="lp-stage">{f.stage}</div>
          </div>
        </section>
      ))}

      <section className="lp-sec lp-sec--footer" id="download" data-tone="dark">
        <div className="lp-wrap lp-wrap--center">
          <h2 className="lp-display lp-display--inv">
            <span className="lp-rise">{t('footer.title1')}</span>
            <span className="lp-rise">{t('footer.title2')}</span>
          </h2>
          <StoreButtons t={t} dark />
          <div className="lp-about">
            <h2>{t('about.title')}</h2>
            <p>{t('about.schedule')}</p>
            <p>{t('about.solo')}</p>
            <p>{t('about.custom')}</p>
          </div>
        </div>
        <footer className="lp-foot">
          <img src="/landing/warding.svg" alt="Warding" height={18} />
          <p>© Warding</p>
        </footer>
      </section>
      </div>
    </main>
  );
}
