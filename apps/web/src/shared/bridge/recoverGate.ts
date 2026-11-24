/**
 * 인증 복구 시도를 화면당 한 번으로 묶는 문턱.
 *
 * 복구가 성공해도 서버가 계속 401 이면 같은 화면이 다시 `AuthRecover` 를 그린다 — 문턱이 없으면
 * 요청 → 새로고침 → 요청이 무한히 돈다. 같은 경로에서 [RECOVER_WINDOW_MS] 안에 이미 시도했으면 막는다.
 * 시각을 두는 이유: 한 번만 막으면 사용자가 나중에 다시 들어와도 영영 복구하지 못한다.
 */
export const RECOVER_WINDOW_MS = 20_000;

type StoreLike = Pick<Storage, 'getItem' | 'setItem'>;

/** 시도해도 되면 true 를 돌려주고 기록한다. 저장소를 못 쓰면(차단 등) 안전하게 false — 무한 루프보다 낫다. */
export function claimRecoverAttempt(
  store: StoreLike | undefined,
  path: string,
  now: number = Date.now(),
): boolean {
  if (!store) return false;
  const key = `warding:authRecover:${path}`;
  try {
    const last = Number(store.getItem(key) ?? '0');
    if (Number.isFinite(last) && last > 0 && now - last < RECOVER_WINDOW_MS) return false;
    store.setItem(key, String(now));
    return true;
  } catch {
    return false;
  }
}
