/**
 * `YYYY.MM.DD` — Dart 의 `DateFormat('yyyy.MM.dd')` 와 같은 표기다.
 *
 * **한 곳에 모은 이유.** 같은 포맷을 세 군데가 제각각 만들고 있었다 — 공지 상세는
 * `toISOString()` 으로 UTC 날짜를, `timeAgo` 는 `getMonth()` 로 로컬 날짜를 썼다.
 * 시간대가 다르면 같은 글이 화면마다 하루 다른 날짜를 말한다.
 *
 * **KST(UTC+9)로 고정한다.** 전에는 "로컬 필드" 를 썼는데, 서버 컴포넌트에서 부르면
 * 로컬이 서버 시간대(Vercel 은 UTC)라 KST 00~09시에 쓴 글이 **전날 날짜**로 보였고,
 * 같은 값을 클라이언트(KST)가 그리면 하이드레이션 불일치도 났다. 사용자가 한국 한 지역이라
 * 기기 시간대와 결과가 같고(Dart 의 기기 시간대 표기와도 같다), 서버·클라이언트가 항상
 * 같은 문자열을 낸다. `todayKst`(일정 캘린더)와 같은 방식이다.
 * 해외 사용자를 받게 되면 기기 시간대를 브리지로 받아야 한다.
 */
export function formatDate(time: Date): string {
  const k = new Date(time.getTime() + 9 * 3600_000);
  const m = String(k.getUTCMonth() + 1).padStart(2, '0');
  const d = String(k.getUTCDate()).padStart(2, '0');
  return `${k.getUTCFullYear()}.${m}.${d}`;
}
