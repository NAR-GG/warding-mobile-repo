/**
 * 링크 → 임베드 판별 — Dart `CommunityPostBlock.embedProviderOf`·`youtubeVideoId` 의 복제.
 * **한쪽을 고치면 반드시 다른 쪽도 본다.**
 */

function hostOf(url: string): string | null {
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return host === '' ? null : host;
  } catch {
    return null;
  }
}

/** 유튜브·치지직·SOOP·X 면 provider 이름, 아니면 null(일반 링크). */
export function embedProviderOf(url: string): string | null {
  const host = hostOf(url);
  if (host === null) return null;
  const matches = (domain: string): boolean =>
    host === domain || host.endsWith(`.${domain}`);

  if (matches('youtube.com') || matches('youtu.be')) return 'youtube';
  if (matches('chzzk.naver.com')) return 'chzzk';
  if (matches('sooplive.co.kr') || matches('afreecatv.com')) return 'soop';
  if (matches('x.com') || matches('twitter.com')) return 'x';
  return null;
}

/** 유튜브 URL 의 영상 id(썸네일용). 못 찾으면 null. */
export function youtubeVideoId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  const segs = u.pathname.split('/').filter((s) => s !== '');

  if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
    return segs[0] ?? null;
  }
  // `includes` 면 `notyoutube.com`·`youtube.com.evil.com` 도 통과한다 — embedProviderOf 와 같은 경계를 쓴다.
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const v = u.searchParams.get('v');
    if (v !== null && v !== '') return v;
    // /shorts/{id}, /embed/{id}, /live/{id}
    if (segs.length >= 2 && ['shorts', 'embed', 'live'].includes(segs[0]!)) {
      return segs[1] ?? null;
    }
  }
  return null;
}
