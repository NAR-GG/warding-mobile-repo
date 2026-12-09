'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Ad } from 'warding-api';

import { getPref, requestNavigate, setPref } from '@/shared/bridge';
import { WebLink } from '@/shared/web-link';

import { RecruitCard, RegisteredAd } from '@/widgets/cheer-ad-banner';

/** 이번 앱 실행에서 가이드 팝업을 띄웠는지 — 광고 팝업이 그 실행을 건너뛴다(웹뷰는 실행 내내 산다). */
const GUIDE_SHOWN_KEY = 'warding.home.guidePopupShown';

const guideShownThisSession = (): boolean => {
  try {
    return sessionStorage.getItem(GUIDE_SHOWN_KEY) === '1';
  } catch {
    return false;
  }
};

const markGuideShown = (): void => {
  try {
    sessionStorage.setItem(GUIDE_SHOWN_KEY, '1');
  } catch {
    /* 못 적어도 이번 열기에서는 이미 띄웠다 */
  }
};

/**
 * 홈 진입 팝업 — Flutter `home_screen.dart` 의 `initState`. **사용 가이드 팝업이 먼저**이고,
 * 그 실행에서 가이드가 떴으면 응원 광고 팝업은 건너뛴다(가이드가 우선).
 *
 * - 가이드: 현재 버전을 이미 봤는지(`guidePopupSeen`)를 기기 설정으로 읽는다. 어느 버튼으로
 *   닫든 '봤다'고 기록한다 — '다음에 볼게요'도 마찬가지다(Dart 와 같다). '가이드 보기'는 네이티브
 *   가이드 화면(`navigate('guide')`)을 연다 — 가이드 내용이 앱에 담겨 있다.
 * - 광고: '오늘 하루 보지 않기'(`cheerAdPopupDismissedToday`)를 오늘(KST) 눌렀으면 안 뜬다.
 *   네이티브는 디버그 빌드에서 이 기록을 무시하지만 웹은 알 수 없어 항상 따른다.
 *
 * **브리지가 없으면(브라우저) 설정을 못 읽어 아무것도 띄우지 않는다** — 읽지 못한 채로 띄우면
 * 이미 본 사용자에게 다시 뜨기 때문이다.
 */
export function HomePopups({ popupAd }: { popupAd: Ad | null }) {
  const [which, setWhich] = useState<'guide' | 'ad' | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        if ((await getPref('guidePopupSeen')) === 'false') {
          if (!alive) return;
          markGuideShown();
          setWhich('guide');
          return;
        }
        if (guideShownThisSession()) return;
        if ((await getPref('cheerAdPopupDismissedToday')) === 'false' && alive) setWhich('ad');
      } catch {
        /* 설정을 못 읽으면 띄우지 않는다 */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (which === 'guide') return <GuidePopup onClose={() => setWhich(null)} />;
  if (which === 'ad') return <AdPopup ad={popupAd} onClose={() => setWhich(null)} />;
  return null;
}

function GuidePopup({ onClose }: { onClose: () => void }) {
  const t = useTranslations('home');
  // 어느 버튼으로 닫든 '봤다'고 기록한다. 실패해도 이번에는 닫는다(다음에 다시 뜰 뿐이다).
  const close = (openGuide: boolean) => {
    void setPref('guidePopupSeen', 'true').catch(() => undefined);
    onClose();
    if (openGuide) requestNavigate('guide');
  };
  return (
    <div className="hm-pop" role="dialog" aria-modal="true" aria-label={t('guideTitle')}>
      <div className="hm-pop__card hm-pop__card--guide">
        <span className="hm-pop__badge">{t('guideBadge')}</span>
        <h2 className="hm-pop__title">{t('guideTitle')}</h2>
        <p className="hm-pop__msg">{t('guideMessage')}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hm-pop__guide" src="/images/guide.png" alt="" />
        <div className="hm-pop__actions">
          <button type="button" className="hm-pop__btn" onClick={() => close(false)}>
            {t('guideDismiss')}
          </button>
          <button type="button" className="hm-pop__btn hm-pop__btn--primary" onClick={() => close(true)}>
            {t('guideConfirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

function AdPopup({ ad, onClose }: { ad: Ad | null; onClose: () => void }) {
  const t = useTranslations('home');
  // 저장을 끝낸 뒤에 닫는다 — 먼저 닫으면 저장이 끝나기 전에 홈이 다시 열려 팝업이 또 뜰 수 있다.
  const dismissToday = async () => {
    await setPref('cheerAdPopupDismissedToday', 'true').catch(() => undefined);
    onClose();
  };
  return (
    <div className="hm-pop" role="dialog" aria-modal="true" aria-label={t('cheerAdTitle')}>
      <div className="hm-pop__card hm-pop__card--ad">
        {ad !== null ? (
          <RegisteredAd ad={ad} slot="popup" />
        ) : (
          <WebLink className="hm-ad__link" href="/cheer-ad">
            <RecruitCard slot="popup" />
          </WebLink>
        )}
        <div className="hm-pop__bar">
          <button type="button" onClick={() => void dismissToday()}>
            {t('adPopupDismissToday')}
          </button>
          <span className="hm-pop__sep" aria-hidden="true" />
          <button type="button" onClick={onClose}>
            {t('adPopupClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
