import './landing.css';

import type { ReactNode } from 'react';

import { ANDROID_URL, IOS_URL } from '@/shared/lib/storeLinks';

import { FAQS } from '../config/faq';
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

const FEATURES: Feature[] = [
  {
    id: 'subscribe',
    label: '마이 구독',
    tone: 'light',
    title: ['좋아하는 팀 경기,', '솔랭까지 챙겨보세요'],
    lines: ['온보딩에서 선택한 팀과 선수가 자동으로 구독돼요.', '응원하는 팀, 선수가 더 있다면 구독 설정에서 언제든 추가할 수 있어요.'],
    stage: (
      <div className="lp-combo">
        <Shot src="/landing/guide-2.png" width={780} height={1317} alt="구독 설정 화면" className="lp-bare--crop" />
        <Shot src="/landing/guide-4.png" width={747} height={876} alt="팀 알림 설정" className="lp-over lp-over--right" />
      </div>
    ),
  },
  {
    id: 'mypage',
    label: '마이 페이지',
    tone: 'violet',
    title: ['경기, 솔랭 알림을', '내 맘대로 커스텀'],
    lines: ['응원하는 팀, 선수에 대한 알림 세부 설정을', '마이페이지에서 직접 바꿀 수 있어요.'],
    stage: (
      <div className="lp-combo">
        <Shot src="/landing/guide-3.png" width={780} height={1317} alt="마이 페이지 화면" className="lp-bare--crop" />
        <Shot src="/landing/guide-4-2.png" width={855} height={384} alt="솔랭 알림 설정" className="lp-over lp-over--left" />
      </div>
    ),
    flip: true,
  },
  {
    id: 'custom',
    label: '맞춤 설정',
    tone: 'lilac',
    title: ['내가 쓰기 편하게', '와딩을 맞춰 보세요'],
    lines: ['방해 금지 모드, 캘린더 시작 요일 설정 등을 이용해', '더 편리하게 앱을 사용해 보세요.'],
    stage: (
      <div className="lp-cards">
        <Shot src="/landing/guide-5.png" width={916} height={204} alt="방해 금지 모드" />
        <Shot src="/landing/guide-5-2.png" width={876} height={204} alt="스포 방지 카드" />
        <Shot src="/landing/guide-5-3.png" width={876} height={369} alt="캘린더 시작 요일" />
      </div>
    ),
  },
  {
    id: 'widget',
    label: '위젯',
    tone: 'light',
    title: ['잠금화면에서도', '와딩과 함께'],
    lines: ['캘린더 위젯, 라이브 위젯, 배경화면 위젯으로', '와딩을 100% 활용해 보세요.'],
    note: '*위 이미지는 연출된 이미지입니다. 실제 적용 화면은 상이할 수 있습니다.',
    stage: <Shot src="/landing/guide-6.png" width={774} height={1661} alt="위젯 화면" />,
    flip: true,
  },
];

const NAV_LABELS = ['앱 다운로드', '와딩', ...FEATURES.map((f) => f.label), '자주 묻는 질문', '시작하기'];

function StoreButtons({ dark }: { dark?: boolean }) {
  return (
    <div className={dark ? 'lp-stores lp-stores--dark' : 'lp-stores'}>
      <a className="lp-store" href={IOS_URL} target="_blank" rel="noreferrer" aria-label="App Store에서 와딩 앱 다운로드">
        <img src="/landing/appstore.png" alt="" width={114} height={26} />
      </a>
      <a className="lp-store" href={ANDROID_URL} target="_blank" rel="noreferrer" aria-label="Google Play에서 와딩 앱 다운로드">
        <img src="/landing/playstore.png" alt="" width={114} height={27} />
      </a>
    </div>
  );
}

export function LandingPage() {
  return (
    <main className="lp" data-tone="dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: LANDING_JSON_LD }} />
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
      />

      <header className="lp-head">
        <img src="/landing/warding.svg" alt="Warding" height={22} />
        <div className="lp-head__links">
          <a className="lp-head__cta" href="/ads">
            광고 신청하기
          </a>
          <a className="lp-head__cta" href="#download">
            앱 다운로드
          </a>
        </div>
      </header>

      <Pager labels={NAV_LABELS} />

      <div className="lp-track">
      <section className="lp-sec lp-sec--hero is-in" id="top" data-tone="dark">
        <div className="lp-wrap">
          <div className="lp-copy">
            <h1 className="lp-hero-title">
              <span>응원이</span>
              <span>식지 않도록</span>
            </h1>
            <p className="lp-hero-sub">
              응원하는 팀과 선수의 경기, 솔랭 소식을
              <br />
              와딩에서 가장 먼저 만나세요.
            </p>
            <StoreButtons />
          </div>
        </div>
        <span className="lp-scroll" aria-hidden />
      </section>

      <section className="lp-sec lp-sec--slogan" id="slogan" data-tone="light">
        <div className="lp-wrap lp-wrap--center">
          <h2 className="lp-display">
            <span className="lp-rise">응원하는 모든 순간이</span>
            <span className="lp-rise">식지 않도록</span>
          </h2>
          <p className="lp-body lp-rise">오늘도 가장 앞서 챙겨드립니다.</p>
        </div>
      </section>

      {FEATURES.map((f) => (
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

      <section className="lp-sec lp-sec--faq" id="faq" data-tone="light">
        <div className="lp-wrap lp-wrap--faq">
          <h2 className="lp-display">자주 묻는 질문</h2>
          <div className="lp-faq">
            {FAQS.map((f) => (
              <article key={f.question} className="lp-faq__item">
                <h3>{f.question}</h3>
                <p>{f.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec--footer" id="download" data-tone="dark">
        <div className="lp-wrap lp-wrap--center">
          <h2 className="lp-display lp-display--inv">
            <span className="lp-rise">지금 와딩으로</span>
            <span className="lp-rise">응원을 시작하세요</span>
          </h2>
          <StoreButtons dark />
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
