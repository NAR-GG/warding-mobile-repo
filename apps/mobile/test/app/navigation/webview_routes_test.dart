import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/api_config.dart';

void main() {
  const host = ApiConfig.webViewHost;

  group('WebRoute.url', () {
    test('파라미터가 없는 경로는 호스트에 경로를 붙인다', () {
      expect(communityListRoute.url(), '$host/community');
      expect(homeRoute.url(), '$host/home');
    });

    test('경로 파라미터를 채운다', () {
      expect(communityPostRoute.url(params: {'id': '12'}), '$host/community/post/12');
      expect(myActivityRoute.url(params: {'tab': 'posts'}), '$host/my-activity/posts');
    });

    test('여러 파라미터를 모두 치환한다', () {
      expect(
        playerRatingRoute.url(params: {'gameId': 'g1', 'participantId': '3'}),
        '$host/rating/g1/3',
      );
    });

    test('파라미터 값은 퍼센트 인코딩한다', () {
      expect(
        noticeRoute.url(params: {'id': 'a b/c?d'}),
        '$host/notice/a%20b%2Fc%3Fd',
      );
    });

    test('경기 상세는 쿼리 자리까지 채운다', () {
      expect(
        matchDetailRoute.url(params: {'id': 'm1', 'tab': 'live', 'set': '2'}),
        '$host/match/m1?tab=live&set=2',
      );
    });

    test('채우지 않은 자리는 그대로 남는다', () {
      expect(playerRoute.url(), '$host/player/:id');
    });

    test('모르는 파라미터는 무시한다', () {
      expect(homeRoute.url(params: {'x': '1'}), '$host/home');
    });

    test('다른 파라미터 이름의 접두사여도 서로 치환하지 않는다', () {
      const route = WebRoute(path: '/x/:game/:gameId', stage: BridgeStage.a);

      expect(route.url(params: {'game': '1', 'gameId': '2'}), '$host/x/1/2');
      expect(route.url(params: {'gameId': '2'}), '$host/x/:game/2');
      expect(route.url(params: {'game': '1'}), '$host/x/1/:gameId');
    });
  });

  group('등록 목록', () {
    test('모든 경로는 슬래시로 시작하고 중복이 없다', () {
      final paths = webviewRoutes.map((r) => r.path).toList();

      expect(paths.every((p) => p.startsWith('/')), isTrue);
      expect(paths.toSet().length, paths.length);
    });

    test('홈 위젯이 월을 정해 여는 일정 경로는 month 쿼리를 채운다', () {
      expect(
        scheduleMonthRoute.url(params: {'month': '2026-12'}),
        '${ApiConfig.webViewHost}/schedule?month=2026-12',
      );
    });

    test('홈 위젯 필터 버튼은 필터 시트가 열린 일정 경로를 연다', () {
      expect(
        scheduleFilterRoute.url(),
        '${ApiConfig.webViewHost}/schedule?sheet=filter',
      );
    });

    test('브리지 단계가 c 인 화면은 계정·상세·설정 화면이다', () {
      final stageC = webviewRoutes
          .where((r) => r.stage == BridgeStage.c)
          .map((r) => r.path)
          .toSet();

      expect(stageC, {
        '/community/post/:id',
        '/account-setting',
        '/withdraw',
        '/calendar-setting',
        '/match-list-setting',
      });
    });
  });
}
