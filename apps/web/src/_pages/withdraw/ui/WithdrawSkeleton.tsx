'use client';

import { useTranslations } from 'next-intl';
import { CommonButton } from 'warding-ui';

import { Lines } from '@/shared/i18n';
import { SkeletonBox } from '@/shared/ui';

import { WithdrawHeader } from './WithdrawHeader';

const WARNING_PATH =
  'M8.99983 6.75017V9.75017M8.99983 12.7502H9.00733M16.2973 13.5002L10.2973 3.00017C10.1665 2.76932 9.97678 2.57731 9.74752 2.44372C9.51826 2.31013 9.25767 2.23975 8.99232 2.23975C8.72698 2.23975 8.46639 2.31013 8.23713 2.44372C8.00787 2.57731 7.81815 2.76932 7.68733 3.00017L1.68733 13.5002C1.55509 13.7292 1.48575 13.9891 1.48633 14.2536C1.48692 14.518 1.55741 14.7776 1.69066 15.006C1.82391 15.2345 2.01519 15.4236 2.2451 15.5543C2.47501 15.685 2.73538 15.7525 2.99983 15.7502H14.9998C15.263 15.7499 15.5215 15.6804 15.7493 15.5486C15.9771 15.4169 16.1662 15.2275 16.2977 14.9995C16.4292 14.7715 16.4984 14.513 16.4983 14.2498C16.4982 13.9866 16.4289 13.7281 16.2973 13.5002Z';

/**
 * 회원 탈퇴 로딩. 닉네임이 들어가는 첫 줄만 박스고, 나머지 안내·피드백·고객센터·탈퇴 버튼은
 * 고정 문구라 실제와 같은 클래스로 그대로 그린다(버튼은 누르는 즉시 탈퇴라 동작을 달지 않는다).
 */
export function WithdrawSkeleton() {
  const t = useTranslations('withdraw');
  // 헤드라인 둘째 줄은 닉네임과 무관한 고정 문구다.
  const headlineRest = t('headline', { nickname: '' }).split('\n').slice(1).join('\n');
  return (
    <div className="withdraw-page">
      <WithdrawHeader />
      <div className="withdraw-body">
        <h1 className="withdraw-headline">
          <div aria-hidden="true" style={{ height: 'calc(18 * 1.45 * var(--scale))', display: 'flex', alignItems: 'center' }}>
            <SkeletonBox w={150} h={18} />
          </div>
          <Lines text={headlineRest} />
        </h1>
        {[t('warningData'), t('warningImmediate')].map((text) => (
          <div className="withdraw-warning" key={text}>
            <svg className="withdraw-warning__icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d={WARNING_PATH} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="withdraw-warning__text">{text}</p>
          </div>
        ))}
      </div>
      <div className="withdraw-feedback">
        <p className="withdraw-feedback__text">
          <Lines text={t('feedback')} />
        </p>
        <div className="account-row account-row--link account-row--strong">
          <span className="account-row__label">{t('customerService')}</span>
          <span className="account-row__chevron" aria-hidden="true">
            <svg viewBox="0 0 18 18" fill="none">
              <path
                d="M6.75 13.5L11.25 9L6.75 4.5"
                stroke="#A6A7AB"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
      </div>
      <div className="withdraw-submit">
        <CommonButton variant="light">{t('submit')}</CommonButton>
      </div>
    </div>
  );
}
