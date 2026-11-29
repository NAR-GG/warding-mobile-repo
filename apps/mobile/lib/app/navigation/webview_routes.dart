/// 웹으로 간 화면의 **단일 출처**.
///
/// 어느 화면이 웹으로 갔는지 한 파일에서 보인다. 네이티브 화면 단위와 웹
/// 라우트가 **1:1이어야** 뒤로가기가 어긋나지 않는다 — 웹 안에서 자유롭게
/// 라우팅하면 네이티브 스택과 틀어진다.
library;

import 'package:warding/core/config/api_config.dart';

/// 전환된 화면 한 건.
class WebRoute {
  const WebRoute({required this.path, required this.stage});

  /// 웹 경로. 호스트를 뺀 부분이다.
  final String path;

  /// 이 화면이 요구하는 브리지 단계. 네이티브가 무엇을 준비해야 하는지 보인다.
  final BridgeStage stage;

  /// 전체 URL.
  String url({Map<String, String> params = const {}}) {
    var p = path;
    params.forEach((k, v) => p = p.replaceAll(':$k', Uri.encodeComponent(v)));
    return '${ApiConfig.webViewHost}$p';
  }
}

/// 브리지 단계. 뒤 단계는 앞 단계를 포함한다.
enum BridgeStage {
  /// 웹 → 네이티브 단방향만 쓴다.
  a,

  /// 네이티브 → 웹 브로드캐스트까지 쓴다(로그인 상태 반영 등).
  b,

  /// 양방향 호출까지 쓴다(사진 뷰어·공유).
  c,
}

/// 커뮤니티 글 목록.
///
/// 웹이 가져가는 것은 **목록 본문뿐이다** — 하단 탭·알림 벨·검색·글쓰기 FAB 는
/// 앱 셸이라 네이티브에 남는다. 웹뷰가 탭을 그리면 네이티브 탭과 두 겹이 된다.
///
/// 목록 → 상세가 둘 다 웹이라 항목 탭은 브리지를 거치지 않고 웹 안에서
/// 이동한다. 그래서 읽기 전용이고 Stage A 로 충분하다.
const communityListRoute = WebRoute(path: '/community', stage: BridgeStage.a);

/// 커뮤니티 검색.
///
/// 뒤로가기만 네이티브에 위임하므로 Stage A 다. 결과 카드를 탭하면 상세로
/// 가는데 그것도 웹이라 브리지를 거치지 않는다.
const communitySearchRoute = WebRoute(path: '/community/search', stage: BridgeStage.a);

/// 커뮤니티 글쓰기.
///
/// 사진 첨부는 `<input type="file">` 로 한다 — iOS 는 WKWebView 가 파일 선택
/// 패널을 자체 처리하고, Android 는 `WardingWebView` 가 등록한
/// `setOnShowFileSelector` 가 받는다. 그래서 브리지 단계는 뒤로가기만 쓰는
/// Stage A 다.
const communityWriteRoute = WebRoute(path: '/community/write', stage: BridgeStage.a);

/// 커뮤니티 글 상세. 사진 뷰어를 네이티브로 열어 Stage C 를 쓴다.
const communityPostRoute = WebRoute(path: '/community/post/:id', stage: BridgeStage.c);

/// 마이페이지 "내 활동" — 내가 쓴 글·내가 쓴 댓글·스크랩.
///
/// **탭이 경로로 갈린다**(`:tab` = `posts`·`comments`·`scraps`). 네이티브는
/// 한 화면 안의 `PageView` 였고 진입점 3개가 초기 탭만 달리 줬는데, 웹은
/// 그 셋이 URL 3개와 1:1 로 맞는다 — 각 탭이 자기 데이터를 SSR 로 그린다.
/// 대신 **스와이프 전환이 빠진다**(감수한 차이다).
///
/// 항목을 누르면 커뮤니티 글 상세로 가는데 그것도 웹이라 브리지를 거치지
/// 않는다. 뒤로가기만 위임하므로 Stage A 다.
const myActivityRoute = WebRoute(path: '/my-activity/:tab', stage: BridgeStage.a);

/// 공지 목록. 마이페이지 '공지사항' 행에서 진입한다.
///
/// 목록 → 상세가 둘 다 웹이라 항목 탭은 브리지를 거치지 않는다. 뒤로가기만
/// 네이티브에 위임하므로 Stage A 다.
const noticeListRoute = WebRoute(path: '/notice', stage: BridgeStage.a);

/// 공지 상세. 읽기 전용이라 Stage A 로 충분하다.
const noticeRoute = WebRoute(path: '/notice/:id', stage: BridgeStage.a);

/// 광고 안내. 마이페이지 '광고 안내' 행과 응원 광고 상세에서 진입한다.
///
/// **본문은 공지 상세와 같은 것을 그린다** — 백오피스가 `slug=ad-guide`
/// 공지로 관리하고, 네이티브도 `AdGuideScreen` 이 `NoticeDetailScreen` 을
/// 재사용했다. 그래서 경로에 slug 를 받지 않고 고정이다(진입점 둘 다
/// 인자가 없다).
///
/// 하단 '광고 신청하기' 는 구글폼이라 **바깥 브라우저로 나간다.** 웹이
/// `<a>` 로 두면 네이티브의 호스트 판정(`shouldOpenInWebView`)이 걸러내므로
/// 브리지를 쓰지 않는다 — 그래서 뒤로가기만 위임하는 Stage A 다.
const adGuideRoute = WebRoute(path: '/ad-guide', stage: BridgeStage.a);

/// 마이페이지 '내 리뷰/평점'. 내가 작성한 평가 목록이다.
///
/// 항목의 '리뷰보기' 가 선수 평점으로 가는데 **그것도 웹이라 브리지를
/// 거치지 않는다** — 네이티브는 `PlayerRatingScreen` 에 인자를 8개 넘겨야
/// 했는데, 웹은 URL 두 조각이면 상세가 나머지를 스스로 받는다.
///
/// 삭제가 있지만 웹이 서버 액션으로 처리한다. 뒤로가기만 위임하므로
/// Stage A 다.
const myReviewRoute = WebRoute(path: '/my-review', stage: BridgeStage.a);

/// 선수 평점 상세. 내 평점 목록의 '리뷰보기' 에서 들어온다.
///
/// **비회원 조회가 열려 있다**(실측 2026-11-23, HTTP 200). 작성·삭제는
/// 로그인이 필요한데, **웹에 로그인 화면이 없어**(카카오·네이버 SDK 가
/// 네이티브에 있다) 그 한 건만 `navigate('login')` 으로 네이티브를 부른다.
/// 그래서 Stage A 다.
const playerRatingRoute = WebRoute(
  path: '/rating/:gameId/:participantId',
  stage: BridgeStage.a,
);

/// 커뮤니티 알림함. 커뮤니티 헤더의 벨에서 진입한다.
///
/// **이 화면이 웹으로 오면서 브리지가 하나 줄었다** — 벨이
/// `requestNavigate('notification')` 로 네이티브를 부르던 것이 웹 안의
/// 이동(`<Link>`)이 됐다. `kNativeRoutes` 의 `notification` 은 구버전 앱이
/// 보내올 수 있어 남겨 둔다.
///
/// 커뮤니티 알림만 다룬다(`group=COMMUNITY`) — 경기 알림은 마이구독
/// 피드가 담당한다. 뒤로가기만 위임하므로 Stage A 다.
const notificationsRoute = WebRoute(path: '/notifications', stage: BridgeStage.a);

/// 계정 설정. 마이페이지 '계정' 행에서 진입한다.
///
/// 닉네임·이메일은 웹이 SSR 로 그린다. **로그아웃은 웹이 못 한다** — 토큰·
/// 소셜 SDK·분석 식별이 네이티브에 있어 Stage C `signOut` 으로 부른다. 그래서
/// Stage C 다.
const accountSettingRoute = WebRoute(path: '/account-setting', stage: BridgeStage.c);

/// 회원탈퇴. 계정 설정의 '회원탈퇴' 행에서 들어온다(그쪽도 웹이라 `Link`).
///
/// 탈퇴 API 호출과 로컬 정리가 `AuthService.withdraw()` 한 곳에 묶여 있어
/// Stage C `withdraw` 로 네이티브를 부른다.
const withdrawRoute = WebRoute(path: '/withdraw', stage: BridgeStage.c);

/// 프로필 수정. 마이페이지 프로필 '수정' 버튼과 응원팀 안내 배너에서 진입한다.
///
/// 사진은 `<input type="file">` 로 고르고 브라우저가 Cloudinary 로 직접
/// 올린다(커뮤니티 글쓰기와 같다). 저장하면 웹이 `goBack()` 으로 닫고, 네이티브가
/// 돌아온 뒤 회원 정보와 홈 위젯을 새로고침한다. 뒤로가기만 위임하므로 Stage A 다.
const profileEditRoute = WebRoute(path: '/profile-edit', stage: BridgeStage.a);

/// 캘린더 설정(시작 요일). 값이 기기 로컬 저장소에 있어 Stage C
/// `getPref`·`setPref` 로 읽고 쓴다.
const calendarSettingRoute = WebRoute(path: '/calendar-setting', stage: BridgeStage.c);

/// 경기 리스트 설정(스포 방지). 캘린더 설정과 같은 이유로 Stage C 다.
const matchListSettingRoute = WebRoute(path: '/match-list-setting', stage: BridgeStage.c);

/// 응원 광고 신청 안내. 응원 광고 팝업·배너가 연다.
///
/// 정적 화면이다(API 없음). '상세 보기' 가 같은 웹의 `/ad-guide` 로 이어지므로
/// 브리지는 뒤로가기뿐인 Stage A 다.
const cheerAdRoute = WebRoute(path: '/cheer-ad', stage: BridgeStage.a);

/// 마이 구독 설정(팀·선수 알림 세부 설정). 쓰기는 웹의 서버 액션이 하고, 로그인이
/// 필요하면 `requestNavigate('login')` 으로 네이티브가 로그인을 띄운다.
/// 구독 관리(`/subscription-settings`)로는 웹끼리 이어지므로 Stage A 다.
const mySubscriptionSettingRoute = WebRoute(path: '/my-subscription-setting', stage: BridgeStage.a);

/// 구독 설정(팀·선수 구독 관리). 홈 빈 카드의 '선수 구독하기' 와 마이 구독 설정의
/// '구독 관리' 가 연다.
const subscriptionSettingsRoute = WebRoute(path: '/subscription-settings', stage: BridgeStage.a);
/// 선수 페이지. 홈 솔랭 카드·월즈 솔랭 목록(내 선수)에서 진입한다.
///
/// **읽기 전용 1단계다.** 구독 시트·응원·경기 알림·5초 실시간 폴링은 아직
/// 웹에 없고, 그 동안은 네이티브 `PlayerScreen` 이 남아 있다(되돌리려면 두
/// 진입점의 `openWebRoute` 를 `PlayerScreen.open` 으로 바꾼다). 선수 → 선수
/// (같이 만난 선수) 이동도 웹 안의 `WebLink` 라 브리지를 거치지 않는다.
/// 뒤로가기만 위임하므로 Stage A 다.
const playerRoute = WebRoute(path: '/player/:id', stage: BridgeStage.a);

/// 내 선수(구독 전체). 홈 "구독 N명 전체"에서 진입한다.
///
/// 보기 전용이라 줄을 눌러도 이동하지 않는다(네이티브와 같다). 로그인이 필요해
/// 비회원은 빈 목록이다 — 로그인 유도 버튼도 두지 않는다. 브리지는 뒤로가기뿐인
/// Stage A 다. 네이티브 `MyPlayersScreen` 은 남겨 둔다(되돌리려면 홈의
/// `_openMyPlayers` 를 `MyPlayersScreen` push 로 바꾼다).
const myPlayersRoute = WebRoute(path: '/my-players', stage: BridgeStage.a);

/// 하단 탭 '내 선수' — 구독한 선수의 선수 페이지를 **탭 루트**로 그린다.
///
/// 어느 선수인지는 웹이 `?id=`(없으면 구독 목록의 첫 선수)로 정한다 — 선수 칩은 웹 안에서
/// `replace` 로 id 만 바꾸므로 네이티브 스택과 무관하다. 뒤로가기가 없고(탭 루트) 하단 네비는
/// 탭 셸이 얹는다. 홈 '구독 N명 전체'([myPlayersRoute])는 이 탭이 아니라 **구독 선수 목록**
/// (솔랭 현황 목록)이라 그대로 둔다. 브리지는 [playerRoute] 와 같은 Stage A 다.
const myPlayerRoute = WebRoute(path: '/my-player', stage: BridgeStage.a);

/// 일정(월 캘린더 + 이어지는 경기 목록). 쿼리 `month`·`date`·`league`·`season`·`sort`·`team`
/// 이 상태다. 하단 탭 '경기일정'(경기리스트 포함)과 홈의 '일정 전체'가 이 경로를 연다 —
/// 경기 카드는 웹 안의 `/match/:id` 로 가고(`WebLink`), 알림 벨 로그인만 기존
/// `navigate('login')` 이라 Stage A 다. 필터는 `getPref`/`setPref('matchListFilter')`
/// 로 네이티브 경기리스트와 같은 저장 키를 공유한다. 네이티브 `ScheduleScreen` 은 남겨
/// 둔다(되돌리려면 `tab_navigation.dart`·홈·마이구독의 일정 진입을 `ScheduleScreen` 으로).
const scheduleRoute = WebRoute(path: '/schedule', stage: BridgeStage.a);

/// 경기 상세. `MatchDetailRouter` 가 여는 유일한 창구다 — 경기 목록·일정·알림·푸시·
/// 라이브 위젯이 전부 여기로 온다.
///
/// 쿼리 `tab`(0 픽·1 이벤트·2 평점)·`set` 은 [MatchDetailRouter] 가 넘긴다(`set` 이
/// 없으면 `auto`). 평점 상세로 가는 이동은 웹 안의 `/rating/...` 이라 브리지를 거치지
/// 않고, 알림 벨의 로그인만 기존 `navigate('login')` 이라 Stage A 다. 네이티브
/// `MatchDetailScreen` 은 남겨 둔다 — 되돌리려면 `MatchDetailRouter.useWeb` 을 false 로.
const matchDetailRoute = WebRoute(path: '/match/:id?tab=:tab&set=:set', stage: BridgeStage.a);

/// 마이 구독 피드(하단 탭). 알림 목록·필터·날짜 점프·스와이프 삭제는 웹이 하고,
/// 비회원 로그인은 기존 `navigate('login')`(Stage A)을 쓴다 — 새 메시지가 없다.
///
/// **알림 권한 안내 배너는 웹에 없다**(OS 권한이라 웹이 모른다). 네이티브
/// `SubscriptionScreen` 은 남겨 두었고, 탭 연결은 `tab_navigation.dart` 한 곳이다.
const subscriptionFeedRoute = WebRoute(path: '/subscription-feed', stage: BridgeStage.a);

/// 마이페이지(하단 네비 '마이페이지' 탭의 본문). 하위 화면은 웹끼리 `WebLink` 로
/// 잇고, 사용 가이드·로그인만 기존 `navigate`(Stage A)로 네이티브를 연다.
/// 새 메시지는 없고 기기 설정 키 둘(`mypageTeamBannerTapped`·`appLanguage`)만
/// `kWebPrefs` 에 늘었다.
///
/// 탭 진입은 `tab_navigation.dart` 의 `WebViewTabScreen` 이다. 언어(지구본) 시트는
/// 웹이 그리고 `appLanguage` 로 네이티브 `AppLanguage` 에 쓴다. 네이티브
/// `MypageScreen` 은 되돌릴 길로 남아 있다 — `tab_navigation.dart` 두 곳을 되돌린다.
const mypageRoute = WebRoute(path: '/mypage', stage: BridgeStage.a);

/// 홈. 쿼리 `league` 가 순위표 리그 선택이다.
///
/// 진입은 `home_entry.dart` 의 `buildHomeScreen` 하나다 — 탭·스플래시·로그인·온보딩이 모두 거친다.
/// 되돌리려면 그 파일의 `kHomeUseWeb` 를 false 로 둔다(네이티브 `HomeScreen` 은 남아 있다).
/// 벨·일정·경기리스트·커뮤니티는 네이티브 **탭 전환**(`navigate('tab-…')`)이고, 쇼츠 카드는
/// 네이티브 쇼츠 피드(`navigate('shorts?…')`), 가이드 팝업의 '가이드 보기'는 `navigate('guide')` 다.
const homeRoute = WebRoute(path: '/home', stage: BridgeStage.a);

/// 전환된 화면 전체. 배포 파이프라인의 브리지 계약 가드가 읽는 목록이다.
const webviewRoutes = <WebRoute>[
  communityListRoute,
  communitySearchRoute,
  communityWriteRoute,
  communityPostRoute,
  myActivityRoute,
  noticeListRoute,
  noticeRoute,
  adGuideRoute,
  myReviewRoute,
  accountSettingRoute,
  withdrawRoute,
  profileEditRoute,
  calendarSettingRoute,
  matchListSettingRoute,
  cheerAdRoute,
  playerRoute,
  myPlayersRoute,
  myPlayerRoute,
  playerRatingRoute,
  notificationsRoute,
  mySubscriptionSettingRoute,
  subscriptionSettingsRoute,
  scheduleRoute,
  matchDetailRoute,
  subscriptionFeedRoute,
  mypageRoute,
  homeRoute,
];
