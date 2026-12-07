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
    const t = setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 1000);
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
