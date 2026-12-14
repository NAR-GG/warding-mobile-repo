const BODY = `# 와딩 (Warding)

> 응원하는 LCK·월즈 팀과 선수의 경기 일정, 솔랭 소식을 알림으로 가장 먼저 알려 주는 앱.

## 주요 기능
- 마이 구독: 온보딩에서 고른 팀과 선수를 자동 구독하고, 구독 설정에서 언제든 추가
- 알림 설정: 팀·선수별 경기, 솔랭 알림 세부 설정과 방해 금지 모드, 캘린더 시작 요일
- 위젯: 캘린더 위젯, 라이브 위젯, 배경화면 위젯

## 링크
- [와딩 소개](https://warding.kr/)
- [광고 안내](https://warding.kr/ads)
- [App Store](https://apps.apple.com/app/id6786755741)
- [Google Play](https://play.google.com/store/apps/details?id=com.warding.app)
`;

export function GET() {
  return new Response(BODY, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
