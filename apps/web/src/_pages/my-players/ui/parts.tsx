'use client';

import { useEffect, useState } from 'react';

import { formatElapsed, liveElapsedSeconds } from '../lib/classify';
import { FadeImg } from '@/shared/ui';

/**
 * 진행 중인 판의 경과 시간 — **이 텍스트만** 매초 다시 그린다. 서버의
 * `elapsedSeconds` 는 조회 시점 스냅샷이라 그대로 두면 멈춰 보이므로 `startedAt` 으로
 * 기기 시계에서 다시 계산한다(Dart `_ElapsedClock`·`MyPlayerStatusLine` 의 틱).
 *
 * 처음 그릴 때는 서버가 정한 `initialNow` 를 쓴다 — 서버·클라이언트 첫 렌더가 같아야
 * 하이드레이션이 어긋나지 않는다.
 */
export function LiveElapsed({
  snapshot,
  startedAt,
  initialNow,
}: {
  snapshot: number;
  startedAt: Date | null;
  initialNow: Date;
}) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return <>{formatElapsed(liveElapsedSeconds(snapshot, startedAt, now))}</>;
}

/** 해외 계정으로 하는 판 표시 — "NA" 같은 작은 테두리 칩(Dart `RegionChip`). */
export function RegionChip({ region }: { region: string }) {
  return <span className="mp-region">{region}</span>;
}

/** 팀 코드 배지 — 로고가 있으면 이미지, 없으면 코드 글자(Dart `TeamCodeBadge`). */
export function TeamBadge({
  code,
  url,
  size,
}: {
  code: string;
  url: string | null;
  size: number;
}) {
  const style = { width: `calc(${size} * var(--scale))`, height: `calc(${size} * var(--scale))` };
  return url === null || url === '' ? (
    <span className="mp-badge mp-badge--text" style={style} aria-hidden="true">
      {code.slice(0, 3)}
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="mp-badge" style={style} src={url} alt="" loading="lazy" />
  );
}

/** 얼굴 사진(없으면 이니셜 원) + 오른쪽 아래 팀 배지(Dart `MyPlayerAvatar`). */
export function PlayerAvatar({
  name,
  imageUrl,
  teamCode,
  teamImageUrl,
  diameter = 40,
}: {
  name: string;
  /** 해석이 끝난 URL. */
  imageUrl: string | null;
  teamCode: string;
  teamImageUrl: string | null;
  diameter?: number;
}) {
  const [failed, setFailed] = useState(false);
  const size = `calc(${diameter} * var(--scale))`;
  const initials = name.length <= 2 ? name.toUpperCase() : name.slice(0, 2).toUpperCase();
  const showImage = imageUrl !== null && imageUrl !== '' && !failed;
  return (
    <span className="mp-avatar" style={{ width: size, height: size }}>
      <span className="mp-avatar__face">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <FadeImg src={imageUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span className="mp-avatar__initials">{initials}</span>
        )}
      </span>
      {teamCode !== '' ? (
        <span className="mp-avatar__team">
          <TeamBadge code={teamCode} url={teamImageUrl} size={diameter >= 56 ? 22 : 18} />
        </span>
      ) : null}
    </span>
  );
}

/** 구독 벨 아이콘 — Dart `assets/icons/bell-plus.svg`·`bell-check.svg` 와 같은 패스. */
export function BellIcon({ checked }: { checked: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={
          checked
            ? 'M10.2682 21C10.4438 21.304 10.6963 21.5565 11.0003 21.732C11.3043 21.9075 11.6492 21.9999 12.0002 21.9999C12.3513 21.9999 12.6962 21.9075 13.0002 21.732C13.3042 21.5565 13.5567 21.304 13.7322 21M15.0002 7.99999L17.0002 9.99999L21.0002 5.99999M16.8609 4.48239C16.1175 3.45513 15.0678 2.68981 13.8624 2.29627C12.6569 1.90273 11.3578 1.90121 10.1515 2.29192C8.94516 2.68264 7.89362 3.4455 7.1478 4.47101C6.40199 5.49652 6.00025 6.73195 6.00025 7.99999C6.00025 12.499 4.58925 13.956 3.26225 15.326C3.13161 15.4692 3.0454 15.6472 3.0141 15.8385C2.9828 16.0298 3.00777 16.226 3.08595 16.4034C3.16414 16.5807 3.29218 16.7315 3.4545 16.8375C3.61682 16.9434 3.80642 16.9998 4.00025 17H20.0002C20.194 17.0001 20.3837 16.9438 20.5461 16.8381C20.7085 16.7324 20.8367 16.5817 20.9151 16.4045C20.9935 16.2273 21.0187 16.0311 20.9877 15.8398C20.9566 15.6485 20.8707 15.4703 20.7402 15.327L20.7379 15.3246C20.2077 14.7774 19.6646 14.2169 19.2032 13.454'
            : 'M10.2684 21.0001C10.4439 21.3041 10.6964 21.5565 11.0004 21.732C11.3044 21.9076 11.6493 22 12.0004 22C12.3514 22 12.6963 21.9076 13.0003 21.732C13.3043 21.5565 13.5568 21.3041 13.7324 21.0001M15.0004 8.00005H21.0004M18.0004 5.00005V11.0001M20.0024 14.4641C20.2299 14.767 20.4764 15.0552 20.7404 15.3271C20.8708 15.4704 20.9568 15.6485 20.9878 15.8398C21.0188 16.0311 20.9936 16.2273 20.9152 16.4046C20.8369 16.5818 20.7086 16.7324 20.5462 16.8382C20.3838 16.9439 20.1942 17.0001 20.0004 17.0001H4.00036C3.80656 17.0001 3.61692 16.9439 3.45449 16.8382C3.29207 16.7324 3.16386 16.5818 3.08547 16.4046C3.00707 16.2273 2.98187 16.0311 3.01292 15.8398C3.04397 15.6485 3.12993 15.4704 3.26036 15.3271C4.59036 13.956 6.00036 12.4991 6.00036 8.00005C6.00048 6.97103 6.26524 5.95933 6.76921 5.06217C7.27319 4.16502 7.99943 3.41255 8.87815 2.87708C9.75687 2.34161 10.7585 2.04114 11.7869 2.00453C12.8153 1.96792 13.8358 2.19642 14.7504 2.66805'
        }
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
