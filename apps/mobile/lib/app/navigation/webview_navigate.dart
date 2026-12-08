import 'dart:convert';

import 'package:flutter/material.dart';

import 'package:warding/app/navigation/tab_navigation.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/features/guide/presentation/screens/guide_screen.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_1.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_2.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_3.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_4.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_5.dart';
import 'package:warding/features/guide/presentation/screens/page/guide_page_6.dart';
import 'package:warding/features/login/presentation/screens/login_screen.dart';
import 'package:warding/features/notification/presentation/screens/notification_screen.dart';
import 'package:warding/features/shorts/domain/entities/story_video.dart';
import 'package:warding/features/shorts/presentation/screens/shorts_feed_screen.dart';
import 'package:warding/features/shorts/presentation/viewmodels/shorts_feed_viewmodel.dart';

/// 웹이 요청하는 네이티브 화면 이동(Stage A `navigate`)의 **단일 출처**.
///
/// 웹은 화면 이름만 보내고(`requestNavigate('notification')`) 어느 위젯을
/// 띄울지는 네이티브가 정한다 — 웹이 Flutter 화면을 알 필요가 없다.
///
/// **이름을 추가하면 여기만 고친다.** `kBridgeCapabilities` 의 `navigate` 는
/// "이 메시지를 처리할 수 있다" 를 뜻하고, 어떤 대상을 아는지는 이 표가
/// 답한다. 모르는 이름은 [openNativeRoute] 가 false 를 돌려준다.
///
/// 웹 쪽 짝은 `requestNavigate` 호출부다. 코드 생성이 없으므로 이름이
/// 어긋나면 런타임에야 드러난다.
class NativeRoute {
  const NativeRoute({
    required this.analyticsPage,
    required this.builder,
    this.fullscreenDialog = false,
  });

  /// 화면 전환 계측에 쓰는 이름.
  final String analyticsPage;

  /// [params] 는 이름 뒤 `?` 에 실려 온 값이다(`shorts?start=3`). 없으면 빈 맵.
  final Widget Function(BuildContext context, Map<String, String> params)
  builder;

  /// 전체화면으로 연다(쇼츠 피드). 기본은 일반 화면 전환이다.
  final bool fullscreenDialog;
}

/// 웹이 열 수 있는 네이티브 화면.
///
/// **표와 빌더를 한 자리에 둔다** — 둘로 나누면 이름만 추가하고 빌더를
/// 빠뜨려도 컴파일이 통과한다.
final Map<String, NativeRoute> kNativeRoutes = {
  // 커뮤니티 알림함. 벨은 웹이 그리고 화면은 네이티브가 연다 —
  // 커뮤니티 밖 저장소를 읽고 앱 생명주기·푸시 신호에 묶여 있다.
  'notification': NativeRoute(
    analyticsPage: AnalyticsPage.notification,
    builder: (_, _) => const NotificationScreen(),
  ),
  // 로그인. **웹에 로그인 화면이 없다** — 카카오·네이버 SDK 가 네이티브에
  // 있어서 웹으로 옮길 수 없다. 평점 작성처럼 로그인이 필요한 자리에서
  // 웹이 이 이름을 보낸다.
  //
  // 돌아오면 쿠키가 새로 심기므로(`webview_auth.dart`) 웹을 다시 로드해야
  // 로그인 상태가 반영된다 — 그 일은 `WebViewScreen` 이 복귀 시 한다.
  'login': NativeRoute(
    analyticsPage: AnalyticsPage.login,
    builder: (_, _) => const LoginScreen(),
  ),
  // 사용 가이드 전체화면 캐러셀. 마이페이지의 '와딩 사용가이드' 행과 홈의 가이드
  // 팝업 '가이드 보기' 가 연다 — 내용이 앱에 담긴 네이티브 화면이라 웹에 없다.
  'guide': NativeRoute(
    analyticsPage: AnalyticsPage.guide,
    builder: (context, _) => GuideScreen(
      pages: [
        guidePage1(context),
        guidePage2(context),
        guidePage3(context),
        guidePage4(context),
        guidePage5(context),
        guidePage6(context),
      ],
    ),
  ),
  // 쇼츠 전체화면 세로 피드. 홈 쇼츠 카드가 연다. 웹이 홈에 받아 둔 목록을 그대로
  // 실어 보낸다(`data` — 네이티브 홈이 `initialVideos` 로 넘기던 것과 같다).
  // 파라미터: `data`(JSON 배열)·`start`(시작 위치)·`filter`(`all`|`team`)·
  // `size`(홈이 받은 페이지 크기)·`team`(응원팀 코드, 없으면 비움).
  'shorts': NativeRoute(
    analyticsPage: AnalyticsPage.shorts,
    fullscreenDialog: true,
    builder: (_, p) => ShortsFeedScreen(
      initialVideos: parseShortsData(p['data']),
      startIndex: _positiveOr(p['start'], 0, allowZero: true),
      filter: p['filter'] == 'team'
          ? ShortsFeedFilter.team
          : ShortsFeedFilter.all,
      initialPageSize: _positiveOr(
        p['size'],
        ShortsFeedViewModel.defaultPageSize,
      ),
      resolveTeamCode: () async {
        final team = p['team'];
        return team == null || team.isEmpty ? null : team;
      },
    ),
  ),
};

/// 웹이 실어 보낸 쇼츠 목록(JSON)을 [StoryVideo] 로 옮긴다. 모양이 틀린 항목은
/// 건너뛴다 — 목록이 비면 피드가 스스로 처음부터 받는다.
List<StoryVideo> parseShortsData(String? raw) {
  if (raw == null || raw.isEmpty) return const [];
  try {
    final list = jsonDecode(raw);
    if (list is! List) return const [];
    return [
      for (final e in list)
        if (e is Map<String, dynamic> && e['id'] is num && e['yt'] is String)
          StoryVideo(
            videoId: (e['id'] as num).toInt(),
            youtubeVideoId: e['yt'] as String,
            title: e['title'] as String? ?? '',
            videoUrl: e['url'] as String? ?? '',
            thumbnailUrl: e['thumb'] as String? ?? '',
            channelName: e['channel'] as String? ?? '',
            viewCount: (e['views'] as num?)?.toInt() ?? 0,
            teamCode: e['team'] as String? ?? '',
            channelProfileUrl: e['profile'] as String? ?? '',
          ),
    ];
  } catch (_) {
    return const [];
  }
}

/// 하단 탭 전환 이름 — `tab-schedule` 처럼 `tab-` 뒤에 [AppNavTab] 이름이 온다.
/// 웹이 탭 밖 화면(홈의 '일정 전체' 등)에서 **탭을 갈아끼울** 때 쓴다 — 일반 push 가
/// 아니라 [replaceWithTabScreen] 이라 하단 네비의 활성 표시와 스택이 맞는다.
const String _tabPrefix = 'tab-';

/// `tab-<탭>?...` 에 실려 온 값 중 **그 탭이 받는 것만** 골라 웹 쿼리로 돌려준다. 없으면 null.
///
/// 지금은 `tab-myPlayer?id=<선수 id>`(내 선수 탭에서 그 선수의 페이지를 연다)뿐이다. 웹이 보낸
/// 값이라 그대로 믿지 않는다 — `id` 는 양의 정수 문자열만 받고, 그 밖의 키·값은 버린다.
/// 구버전 앱은 이 쿼리를 모르고 탭만 바꾼다(기본 선수가 보인다).
Map<String, String>? tabEntryQuery(AppNavTab tab, Map<String, String> params) {
  if (tab != AppNavTab.myPlayer) return null;
  final id = params['id'];
  if (id == null || !RegExp(r'^[1-9][0-9]{0,8}$').hasMatch(id)) return null;
  return {'id': id};
}

/// 이름으로 네이티브 화면을 연다. 모르는 이름이면 false.
///
/// 이름 뒤에 `?key=value&...` 로 값을 실을 수 있다(`shorts?start=3`) — 새 브리지
/// 메시지 없이 기존 `navigate` 의 `route` 문자열만 쓴다. 값은 URL 인코딩한다.
///
/// **열었는지를 돌려준다.** 전에는 `debugPrint` 만 하고 끝나서, 웹은 보냈다고
/// 믿고 사용자는 버튼이 안 먹는 이유를 몰랐다 — `navigate` 가 능력 목록에
/// 선언돼 있는데 구현이 비어 있었다(`share` 는 미선언이라 웹이 폴백을
/// 골랐는데, 이쪽은 정반대였다).
Future<bool> openNativeRoute(BuildContext context, String target) async {
  final q = target.indexOf('?');
  final name = q < 0 ? target : target.substring(0, q);
  final Map<String, String> params;
  try {
    params = q < 0 ? const {} : Uri.splitQueryString(target.substring(q + 1));
  } catch (_) {
    return false;
  }

  if (name.startsWith(_tabPrefix)) {
    final tab = AppNavTab.values
        .where((t) => t.name == name.substring(_tabPrefix.length))
        .firstOrNull;
    if (tab == null) return false;
    replaceWithTabScreen(context, tab, query: tabEntryQuery(tab, params));
    return true;
  }

  final route = kNativeRoutes[name];
  if (route == null) return false;

  await Navigator.of(context).push(
    MaterialPageRoute<void>(
      fullscreenDialog: route.fullscreenDialog,
      settings: RouteSettings(name: route.analyticsPage),
      builder: (context) => route.builder(context, params),
    ),
  );
  return true;
}

/// 웹이 넘긴 정수 파라미터를 검증한다. 숫자가 아니거나 범위 밖(0 이하, 상한 초과)이면
/// [fallback] — `size=0`·음수가 다음 페이지 요청을 깨뜨리지 않게 한다.
int _positiveOr(String? raw, int fallback, {bool allowZero = false}) {
  final v = int.tryParse(raw ?? '');
  if (v == null || v > 1000) return fallback;
  if (v < 0 || (v == 0 && !allowZero)) return fallback;
  return v;
}
