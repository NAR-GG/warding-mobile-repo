import { useTranslations } from 'next-intl';

/** 마이페이지를 받는 동안 보이는 화면. */
export function MypageSkeleton() {
  const t = useTranslations('mypage');
  return (
    <div className="mpg-root" aria-hidden="true">
      <header className="mpg-header">
        <h1>{t('title')}</h1>
      </header>
      <section className="mpg-profile">
        <span className="mpg-avatar mpg-avatar--empty" />
        <div className="mpg-profile__text">
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--meta" />
        </div>
      </section>
      {[0, 1, 2].map((i) => (
        <section key={i} className="mpg-section">
          <span className="skeleton skeleton--meta" />
          <div className="mpg-card">
            <span className="skeleton skeleton--line" />
            <span className="skeleton skeleton--line" />
          </div>
        </section>
      ))}
    </div>
  );
}
