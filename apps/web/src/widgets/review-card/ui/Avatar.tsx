import { cloudinaryScaled } from '@/shared/lib';
import { FadeImg } from '@/shared/ui';

/**
 * 작성자 아바타 — Flutter `review_card.dart` 의 `_Avatar` 와 같은 자리.
 *
 * 기본 이미지는 Dart 와 같은 `person.png` 다(`public/images/person.png`).
 */
export function Avatar({
  url,
  size,
  className = 'review-card__avatar',
}: {
  url: string | null;
  /** 375 기준 원시값. */
  size: number;
  className?: string;
}) {
  if (url === null || url === '') {
    // 네이티브와 같은 기본 이미지(`assets/images/person.png`) — 실루엣을 따로 그리지 않는다.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={className} src="/images/person.png" alt="" aria-hidden="true" />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <FadeImg
      className={className}
      // 2배까지 선명하게 — 37px 칸에 원본을 받으면 수백 KB 다.
      src={cloudinaryScaled(url, size * 2)}
      alt=""
      aria-hidden="true"
    />
  );
}
