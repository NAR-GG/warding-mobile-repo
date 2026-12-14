// 서버 전용 공개 API — `shared/lib` 의 서버 쪽 출입구. 클라이언트 컴포넌트가 import 하면 `server-only` 가 빌드를 깨뜨린다.
export { readUtcOffset } from './time/utcOffset.server';
export { isClientFetch } from './request/isClientFetch.server';
export { localeAlternates, localizedTitle } from './request/localeAlternates.server';
