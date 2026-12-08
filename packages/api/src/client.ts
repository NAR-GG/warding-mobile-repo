// 서버 전용. 클라이언트가 당기면 빌드가 실패한다 — 토큰이 섞인 fetch 가
// 클라이언트 번들로 새는 것을 타입이 아니라 번들러가 막게 한다.
import 'server-only';

import {
  type Failure,
  type Result,
  err,
  failureFromStatus,
  noDataFailure,
  ok,
  parseFailure,
  toFailure,
} from './failure';

/**
 * 운영 백엔드. Flutter `ApiConfig.host` 와 같은 값이다.
 *
 * **기본값이 운영이라 환경변수를 빼먹어도 안전하다**(앱의 `--dart-define` 규칙과 같다).
 * `WARDING_API_HOST` 는 e2e 가 목 API 서버(`apps/web/e2e/mock-api`)를 가리킬 때만 쓴다.
 */
export const API_HOST = process.env.WARDING_API_HOST ?? 'https://api.nar.kr';
export const API_BASE_URL = `${API_HOST}/api`;

/**
 * 응답을 기다리는 최대 시간.
 *
 * Flutter `kDefaultApiTimeout` 과 같은 15초다 — 서버 정상 응답이 100ms 안팎이라
 * 15초를 넘겼다면 사실상 실패한 요청이라는 판단도 그대로 가져온다.
 */
export const DEFAULT_TIMEOUT_MS = 15_000;

export type RequestOptions = {
  /**
   * Bearer 토큰. **웹은 토큰을 스스로 갖지 않는다** — 네이티브 Keychain 에
   * 있는 것을 브리지로 받아 호출부가 넘긴다. 비회원 조회가 열린 엔드포인트는
   * 없이 부른다.
   */
  token?: string | null;
  timeoutMs?: number;
  /** SSR 에서 Next 의 fetch 캐시를 제어할 때 쓴다. */
  cache?: RequestCache;
  revalidate?: number | false;
  signal?: AbortSignal;
};

function headersFor(token?: string | null): HeadersInit {
  const h: Record<string, string> = { Accept: 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

/**
 * GET 요청 하나. 실패를 던지지 않고 [Result] 로 돌려준다.
 *
 * Flutter repository 가 `Either<Failure, T>` 를 돌려주는 것과 같은 계약이다 —
 * 호출부가 실패 분기를 빠뜨리면 타입에서 걸린다.
 *
 * `parse` 는 JSON 을 도메인 타입으로 옮기는 함수다. 서버 응답 형식이 화면으로
 * 새지 않도록 여기서 끊는다(Flutter 가 `fromJson` 을 repository 안에서만
 * 부르는 것과 같은 경계다).
 */
export async function getJson<T>(
  url: string,
  parse: (json: unknown) => T,
  options: RequestOptions = {},
): Promise<Result<T>> {
  return request('GET', url, parse, options);
}

/**
 * POST 요청 하나. [getJson] 과 같은 계약이고 메서드만 다르다.
 *
 * **쓰기는 캐시하지 않는다** — `cache`·`revalidate` 를 넘기지 않는다. 토글
 * 같은 호출이 캐시되면 두 번째 탭이 서버에 닿지 않는다.
 *
 * 본문이 필요한 호출은 `body` 를 넘긴다. Dart 쪽 토글들(`toggleLike` 등)은
 * 본문 없이 POST 만 보내므로 기본은 없음이다.
 */
export async function postJson<T>(
  url: string,
  parse: (json: unknown) => T,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Result<T>> {
  return request('POST', url, parse, options);
}

/**
 * 본문을 안 돌려주는 POST (읽음 처리 등).
 *
 * **204·빈 본문이 정상 응답이다.** `request` 는 그것을 `noData` 실패로
 * 분류하므로(본문을 기대하는 GET 기준) 여기서 성공으로 되돌린다 —
 * 안 그러면 성공한 요청이 실패로 보인다.
 */
export async function postVoid(
  url: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Result<void>> {
  const res = await request<void>('POST', url, () => undefined, options);
  if (!res.ok && res.failure.kind === 'noData') return ok(undefined);
  return res;
}

/**
 * PUT 요청 하나. [postJson] 과 같은 계약이고 메서드만 다르다.
 *
 * 평점 작성·수정이 **하나의 PUT** 이다(Dart 쪽도 같다 — 신규·수정을 구분하지
 * 않는다). 쓰기라 캐시하지 않는다.
 */
export async function putJson<T>(
  url: string,
  parse: (json: unknown) => T,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Result<T>> {
  return request('PUT', url, parse, options);
}

/**
 * DELETE 요청 하나.
 *
 * **본문 없는 204 가 정상 응답이다.** `request` 는 204 를 `noData` 실패로
 * 분류하므로(본문을 기대하는 GET 기준), 삭제는 그것을 성공으로 되돌린다 —
 * 호출부가 "지웠는데 실패로 보이는" 분기를 쓰지 않게 한다.
 */
export async function deleteJson(
  url: string,
  options: RequestOptions = {},
): Promise<Result<void>> {
  const res = await request<void>('DELETE', url, () => undefined, options);
  if (!res.ok && res.failure.kind === 'noData') return ok(undefined);
  return res;
}

/**
 * 본문이 있는 DELETE — 응답 본문을 읽어야 하는 삭제(좋아요 취소가 바뀐 개수를 돌려준다)용이다.
 * [deleteJson] 은 본문을 버린다. 쓰기라 캐시하지 않는다.
 */
export async function deleteJsonBody<T>(
  url: string,
  parse: (json: unknown) => T,
  options: RequestOptions = {},
): Promise<Result<T>> {
  return request('DELETE', url, parse, options);
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  parse: (json: unknown) => T,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Result<T>> {
  const {
    token,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
    body,
  } = options;
  const withToken = method === 'GET' && Boolean(token);
  const cache = withToken ? (options.cache ?? 'no-store') : options.cache;
  const revalidate = withToken ? undefined : options.revalidate;

  // 외부에서 준 signal 과 타임아웃을 함께 건다. 둘 중 먼저 끊기는 쪽이 이긴다.
  const timer = AbortSignal.timeout(timeoutMs);
  const abort = signal ? AbortSignal.any([signal, timer]) : timer;

  const headers: Record<string, string> = { ...(headersFor(token) as Record<string, string>) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const res = await fetch(url, {
      method,
      headers,
      signal: abort,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(cache ? { cache } : {}),
      ...(revalidate !== undefined ? { next: { revalidate } } : {}),
    });

    // 204·205 는 본문이 없다. 파싱하면 SyntaxError 가 나므로 먼저 가른다.
    if (res.status === 204 || res.status === 205) return err(noDataFailure());

    if (!res.ok) {
      // 서버가 에러 본문을 주면 cause 에 담는다 — 로그에서 원인을 보기 위해서다.
      const body = await res.text().catch(() => '');
      return err(failureFromStatus(res.status, body || undefined));
    }

    const text = await res.text();
    if (text.trim() === '') return err(noDataFailure());

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (e) {
      return err(parseFailure(e));
    }

    // parse 안에서 터지는 것은 응답 형태가 예상과 다른 것이므로 parse 실패다.
    try {
      return ok(parse(json));
    } catch (e) {
      return err(parseFailure(e));
    }
  } catch (e) {
    return err(toFailure(e));
  }
}

export type { Failure, Result };
