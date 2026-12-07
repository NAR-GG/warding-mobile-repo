/**
 * Dart `core/util/app_image.dart` 의 `resolveImageUrl` — 상대 경로는 API 호스트를,
 * `http` 는 `https` 로. 이미지 한 장마다 리다이렉트 왕복이 생기지 않게 처음부터
 * https 로 보낸다. 값이 없으면(null·빈 문자열) 그대로 돌려준다.
 */
export function resolveImageUrl(url: string | null, host: string): string | null {
  if (url === null || url === '') return url;
  if (url.startsWith('/')) return `${host}${url}`;
  if (url.startsWith('http://')) return `https://${url.slice('http://'.length)}`;
  return url;
}
