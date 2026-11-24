import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:warding/app/bridge/webview_screen.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/secure_storage.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/l10n/app_localizations.dart';
import 'package:warding/main.dart' as app;

import 'support/mock_web_server.dart';

/// 로그인 상태 e2e — 탭 웹뷰와 브리지 계약, 로그아웃.
///
/// 앱은 프로세스당 한 번만 띄운다(`main()` 이 전역 초기화를 하므로 테스트마다 다시
/// 부르면 깨진다). 그래서 **하나의 흐름**으로 이어서 검증한다.
///
/// 실행:
/// `flutter test integration_test/app_logged_in_test.dart -d <기기>
///  --dart-define=WEBVIEW_HOST=http://localhost:3199
///  --dart-define=API_HOST=http://localhost:3199`
///
/// - 로그인 토큰은 **가짜 값**을 Keychain 에 심는다(실제 계정·토큰 사용 금지).
/// - 웹과 API 는 [MockWebServer] 가 대신한다. 가짜 토큰으로 운영 API 를 부르면
///   401 → 자동 로그아웃으로 흐름이 끊기기 때문이다. 웹 화면 자체는 Playwright e2e 몫이다.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('로그인 상태 — 탭 웹뷰·브리지 계약·로그아웃', (tester) async {
    final server = await MockWebServer.start();
    addTearDown(server.close);

    await secureStorage.write(key: 'jwt', value: 'e2e.fake.jwt');
    await secureStorage.delete(key: 'refreshToken');

    app.main();

    Future<void> until(
      bool Function() ok,
      String what, {
      int seconds = 40,
    }) async {
      final end = DateTime.now().add(Duration(seconds: seconds));
      while (!ok()) {
        if (DateTime.now().isAfter(end)) {
          fail(
            '시간 초과: $what (웹 요청: '
            '${server.pageRequests.map((r) => r.path).toList()}, 수신: '
            '${server.received.map((r) => "${r.path}:${r.json['type'] ?? r.json['id']}").toList()})',
          );
        }
        await tester.pump(const Duration(milliseconds: 250));
      }
    }

    Map<String, dynamic>? got(String path, bool Function(Map) t) =>
        server.firstReceived(path, t);
    AppBottomNav nav() =>
        tester.widget<AppBottomNav>(find.byType(AppBottomNav));

    // 1) 홈 탭 웹뷰가 뜬다.
    await until(
      () => find.byType(AppBottomNav).evaluate().isNotEmpty,
      '하단 네비(홈 탭 화면)',
    );
    await until(
      () => server.pageRequests.any((r) => r.path == '/home'),
      '/home 요청',
    );

    // 2) 첫 요청부터 인증 쿠키를 들고 있다.
    final first = server.pageRequests.firstWhere((r) => r.path == '/home');
    expect(first.cookie, contains('warding_jwt='));

    // 3) env 방송 — 하단 네비 있음, 능력 목록에 핵심 메시지가 있고 share 는 없다.
    await until(
      () => got('/home', (m) => m['type'] == 'env') != null,
      'env 방송',
    );
    final env =
        got('/home', (m) => m['type'] == 'env')!['env'] as Map<String, dynamic>;
    expect(env['signedIn'], isTrue);
    expect(env['hasBottomNav'], isTrue);
    expect(
      env['supports'] as List,
      containsAll([
        'height',
        'ready',
        'navigate',
        'scroll',
        'navVisible',
        'getPref',
        'setPref',
        'signOut',
      ]),
    );
    expect(env['supports'] as List, isNot(contains('share')));

    // 4) 나머지 탭도 미리 데워져 요청이 들어온다.
    for (final p in ['/schedule', '/community', '/mypage']) {
      await until(
        () => server.pageRequests.any((r) => r.path == p),
        '$p 예열',
        seconds: 60,
      );
    }

    // 5) setPref/getPref 왕복, 화이트리스트 밖 키는 거절.
    server.send('/home', {
      'stage': 'c',
      'id': 'e2e-set',
      'method': 'setPref',
      'key': 'calendarWeekStart',
      'value': 'sunday',
    });
    await until(
      () => got('/home', (m) => m['id'] == 'e2e-set') != null,
      'setPref',
    );
    expect(got('/home', (m) => m['id'] == 'e2e-set')!['ok'], isTrue);
    server.send('/home', {
      'stage': 'c',
      'id': 'e2e-get',
      'method': 'getPref',
      'key': 'calendarWeekStart',
    });
    await until(
      () => got('/home', (m) => m['id'] == 'e2e-get') != null,
      'getPref',
    );
    expect(got('/home', (m) => m['id'] == 'e2e-get')!['value'], 'sunday');
    server.send('/home', {
      'stage': 'c',
      'id': 'e2e-bad',
      'method': 'getPref',
      'key': 'jwt',
    });
    await until(() => got('/home', (m) => m['id'] == 'e2e-bad') != null, '거절');
    expect(got('/home', (m) => m['id'] == 'e2e-bad')!['ok'], isFalse);

    // 6) 모르는 Stage A 는 unsupported 로 되돌아온다.
    server.send('/home', {'stage': 'a', 'type': 'noSuchMessage'});
    await until(
      () => got('/home', (m) => m['type'] == 'unsupported') != null,
      'unsupported 방송',
    );

    // 7) 알림 권한 조회는 응답한다(요청은 시스템 팝업이라 호출하지 않는다).
    server.send('/home', {
      'stage': 'c',
      'id': 'e2e-perm',
      'method': 'getNotificationPermission',
    });
    await until(
      () => got('/home', (m) => m['id'] == 'e2e-perm') != null,
      '알림 권한 응답',
    );
    expect(got('/home', (m) => m['id'] == 'e2e-perm')!['ok'], isTrue);

    // 8) scroll → 하단 네비 축소 후 복귀.
    server.send('/home', {'stage': 'a', 'type': 'scroll', 'y': 400});
    server.send('/home', {'stage': 'a', 'type': 'scroll', 'y': 900});
    await until(() => nav().compact, '네비 축소(compact)');
    server.send('/home', {'stage': 'a', 'type': 'scroll', 'y': 0});
    await until(() => !nav().compact, '네비 복귀');

    // 9) navigate('tab-community') → 커뮤니티 탭 전환.
    server.send('/home', {
      'stage': 'a',
      'type': 'navigate',
      'route': 'tab-community',
    });
    await until(() => nav().currentTab == AppNavTab.community, '커뮤니티 탭 전환');

    // 10) 미리 데워 둔 탭으로 전환한 뒤에도 그 탭의 브리지가 산다(채널을 갈아 끼우지 않는다).
    //     탭 화면은 signOut 을 처리하지 않으므로 거절 응답이 돌아와야 한다
    //     (로그아웃은 계정 설정 같은 push 화면 몫).
    server.send('/community', {
      'stage': 'c',
      'id': 'e2e-out-tab',
      'method': 'signOut',
    });
    await until(
      () => got('/community', (m) => m['id'] == 'e2e-out-tab') != null,
      '전환한 탭의 브리지 응답',
    );
    expect(got('/community', (m) => m['id'] == 'e2e-out-tab')!['ok'], isFalse);
    expect(await secureStorage.read(key: 'jwt'), isNotNull);

    // 11) push 웹 화면(계정 설정)에서 signOut → 로그인 화면, 저장된 토큰 삭제.
    unawaited(
      Navigator.of(tester.element(find.byType(Scaffold).first)).push(
        MaterialPageRoute<void>(
          builder: (_) => const WebViewScreen(route: accountSettingRoute),
        ),
      ),
    );
    await until(
      () => got('/account-setting', (m) => m['type'] == 'env') != null,
      '계정 설정 env',
    );
    server.send('/account-setting', {
      'stage': 'c',
      'id': 'e2e-out',
      'method': 'signOut',
    });
    final l = AppLocalizations.of(tester.element(find.byType(Scaffold).first))!;
    await until(
      () => find.text(l.kakaoLogin).evaluate().isNotEmpty,
      '로그인 화면',
      seconds: 30,
    );
    expect(find.text(l.naverLogin), findsOneWidget);
    expect(await secureStorage.read(key: 'jwt'), isNull);
  });
}
