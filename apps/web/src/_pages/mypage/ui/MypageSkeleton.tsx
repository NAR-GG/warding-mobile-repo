import { SkeletonBox } from '@/shared/ui';

import { LanguageButton } from './LanguageButton';
import { useTranslations } from 'next-intl';

/** 글자 한 줄 자리 — 줄 높이(lh)만큼 자리를 잡고 박스는 세로 가운데에 둔다. */
function Line({ w, h, lh }: { w: number; h: number; lh: number }) {
  return (
    <div style={{ height: `calc(${lh} * var(--scale))`, display: 'flex', alignItems: 'center' }}>
      <SkeletonBox w={w} h={h} />
    </div>
  );
}

function Row({ w, icon = false, count = false }: { w: number; icon?: boolean; count?: boolean }) {
  return (
    <div className={icon ? 'mpg-row mpg-row--icon' : 'mpg-row'}>
      <span className="mpg-row__main">
        <span className="mpg-row__line">
          {icon ? (
            <span className="mpg-row__icon">
              <SkeletonBox w={24} h={24} r={6} />
            </span>
          ) : null}
          <SkeletonBox w={w} h={17} />
        </span>
      </span>
      {count ? (
        <span style={{ marginRight: 'calc(10 * var(--scale))' }}>
          <SkeletonBox w={26} h={14} />
        </span>
      ) : null}
      <span className="mpg-chevron">
        <SkeletonBox w={10} h={16} r={3} />
      </span>
    </div>
  );
}

function Section({ labelW, children }: { labelW: number; children: React.ReactNode }) {
  return (
    <section className="mpg-section">
      <h2 className="mpg-label" style={{ display: 'flex', alignItems: 'center', height: 'calc(38 * var(--scale))', boxSizing: 'border-box' }}>
        <SkeletonBox w={labelW} h={15} />
      </h2>
      <div className="mpg-card">{children}</div>
    </section>
  );
}

/**
 * 마이페이지를 받는 동안 보이는 화면. 실제 화면과 같은 클래스(`mpg-*`)로 헤더·프로필·
 * 섹션 카드·행을 쌓는다. 헤더(제목·언어 버튼)는 실제 그대로다.
 *
 * 응원팀 안내 배너는 '아직 안 눌러 본 사용자'에게만 뜨고 네이티브 저장값을 읽어야 해서
 * 스켈레톤에는 넣지 않는다.
 */
export function MypageSkeleton() {
  const t = useTranslations('mypage');
  return (
    <div className="mpg-root">
      <header className="mpg-header">
        <h1>{t('title')}</h1>
        <LanguageButton />
      </header>

      <div className="mpg-body" aria-hidden="true">
        <section className="mpg-profile">
          <span className="mpg-avatar mpg-avatar--empty skeleton" />
          <div className="mpg-profile__text">
            <div className="mpg-profile__name">
              <div style={{ height: 'calc(24.8 * var(--scale))', display: 'flex', alignItems: 'center' }}>
                <SkeletonBox w={120} h={16} />
              </div>
              <SkeletonBox w={23} h={23} r={11.5} />
            </div>
            <Line w={150} h={14} lh={21.7} />
          </div>
          <SkeletonBox w={58} h={14} />
        </section>

        <div className="mpg-gap" style={{ height: 'calc(55 * var(--scale))' }} />

        <Section labelW={44}>
          <Row w={110} count />
          <Row w={80} />
          <Row w={90} />
          <Row w={50} />
        </Section>

        <Section labelW={60}>
          <Row w={70} icon />
          <Row w={80} icon />
          <Row w={50} icon />
        </Section>

        <Section labelW={60}>
          <div className="mpg-toggle">
            <div className="mpg-toggle__head">
              <SkeletonBox w={110} h={17} />
              <SkeletonBox w={50} h={28} r={14} />
            </div>
            <div style={{ marginTop: 'calc(4 * var(--scale))' }}>
              <Line w={300} h={14} lh={25 / 14 * 14} />
            </div>
          </div>
        </Section>

        <Section labelW={70}>
          <Row w={60} />
          <Row w={70} />
          <Row w={90} />
          <Row w={110} />
        </Section>
      </div>
    </div>
  );
}
