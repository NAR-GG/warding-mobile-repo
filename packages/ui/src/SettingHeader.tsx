/**
 * 설정 상세 헤더 — Flutter `core/ui/nar_setting_header.dart` 의 웹 구현.
 *
 * 패딩 10, 내용 높이 26(전체 46), chevron-left 24 + 간격 16 + 제목 w700 18px
 * 행간 1.45. 공용 [DetailHeader] 와 높이·여백·폰트(SF Pro Display)가 달라 따로 둔다.
 * 계정·캘린더·경기리스트·마이 구독 설정이 쓴다.
 *
 * 뒤로가기는 [DetailHeader] 와 같은 이유로 `onBack` 을 호출부가 넘긴다
 * (웹뷰에서는 브리지로 네이티브에 위임한다).
 */
export type SettingHeaderProps = {
  title: string;
  onBack: () => void;
  /** 접근성 라벨. 서버 컴포넌트라 번역 context 를 못 읽어 호출부가 넘긴다. */
  backLabel?: string;
};

export function SettingHeader({ title, onBack, backLabel = '뒤로' }: SettingHeaderProps) {
  return (
    <header className="wd-setting-header">
      <button
        type="button"
        className="wd-setting-header__back"
        onClick={onBack}
        aria-label={backLabel}
      >
        {/* chevron-left.svg — DetailHeader 의 back.svg 와 경로가 다르다(15,6 → 9,12 → 15,18). */}
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 6L9 12L15 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <h1 className="wd-setting-header__title">{title}</h1>
    </header>
  );
}
