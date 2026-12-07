import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:warding/app/bridge/webview_screen.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/config/secure_storage.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/features/community/presentation/widgets/community_photo_viewer.dart';
import 'package:warding/features/guide/presentation/screens/guide_screen.dart';
import 'package:warding/l10n/app_localizations.dart';
import 'package:warding/main.dart' as app;

import 'support/mock_web_server.dart';
import 'support/shot.dart';

/// 인증 복구·브리지 심화 e2e — 만료 임박 토큰, `refreshAuth`, `navVisible`,
/// `openPhotoViewer`, 네이티브 화면 이동, 언어 쿠키, 리프레시 토큰 무효 → 로그인 화면.
///
/// 실행(앱은 프로세스당 한 번이라 파일이 따로다):
/// `flutter test integration_test/app_auth_test.dart -d <기기>
///  --dart-define=WEBVIEW_HOST=http://localhost:3199
///  --dart-define=API_HOST=http://localhost:3199`
/// 캡처를 남기려면 `--dart-define=E2E_SHOT_DIR=<절대경로>` 와 호스트 감시 스크립트.
/// 토큰은 전부 **가짜**다.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('인증 복구·브리지 심화', (tester) async {
    final server = await MockWebServer.start();
    addTearDown(server.close);

    server.refreshedJwt = MockWebServer.fakeJwt(
      exp: DateTime.now().add(const Duration(hours: 1)),
      tag: 'refreshed',
    );
    // 만료 20초 전 — 60초 여유 안이라 탭에 들어가기 전에 재발급돼야 한다.
    final nearExpiry = MockWebServer.fakeJwt(
      exp: DateTime.now().add(const Duration(seconds: 20)),
      tag: 'old',
    );
    await secureStorage.write(key: 'jwt', value: nearExpiry);
    await secureStorage.write(key: 'refreshToken', value: 'e2e-refresh');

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
            '${server.received.map((r) => "${r.path}:${r.json['type'] ?? r.json['id']}").toList()}, '
            'refresh 호출: ${server.refreshCalls})',
          );
        }
        await tester.pump(const Duration(milliseconds: 250));
      }
    }

    Map<String, dynamic>? got(String path, bool Function(Map) t) =>
        server.firstReceived(path, t);
    Future<Map<String, dynamic>> call(
      String path,
      String id,
      String method, [
      Map<String, dynamic> extra = const {},
    ]) async {
      server.send(path, {'stage': 'c', 'id': id, 'method': method, ...extra});
      await until(() => got(path, (m) => m['id'] == id) != null, '$method 응답');
      return got(path, (m) => m['id'] == id)!;
    }

    // 1) 탭에 들어가기 전에 재발급 — 첫 /home 요청의 쿠키가 새 토큰이다.
    await until(
      () => server.pageRequests.any((r) => r.path == '/home'),
      '/home 요청',
    );
    final first = server.pageRequests.firstWhere((r) => r.path == '/home');
    expect(first.cookie, contains(server.refreshedJwt));
    expect(first.cookie, isNot(contains(nearExpiry)));
    expect(server.refreshCalls, 1);
    expect(await secureStorage.read(key: 'jwt'), server.refreshedJwt);
    await until(() => find.byType(AppBottomNav).evaluate().isNotEmpty, '하단 네비');
    await until(
      () => got('/home', (m) => m['type'] == 'env') != null,
      'env 방송',
    );
    await tester.pump(const Duration(seconds: 2));
    await shot('01-home-tab');

    // 2) refreshAuth — 쿠키만 비었으면 재발급 없이 ok, 서버가 거부했으면 재발급 후 ok.
    final ok1 = await call('/home', 'r1', 'refreshAuth', {
      'serverRejected': false,
    });
    expect(ok1['ok'], isTrue);
    expect(ok1['value'], 'ok');
    expect(server.refreshCalls, 1);
    final ok2 = await call('/home', 'r2', 'refreshAuth', {
      'serverRejected': true,
    });
    expect(ok2['value'], 'ok');
    expect(server.refreshCalls, 2);

    // 3) navVisible=false → 하단 네비가 숨고(탭 불가) true 로 돌아온다.
    bool navShown() {
      final ignore = tester.widget<IgnorePointer>(
        find
            .ancestor(
              of: find.byType(AppBottomNav),
              matching: find.byType(IgnorePointer),
            )
            .first,
      );
      return !ignore.ignoring;
    }

    server.send('/home', {
      'stage': 'a',
      'type': 'navVisible',
      'visible': false,
    });
    await until(() => !navShown(), '네비 숨김');
    await tester.pump(const Duration(milliseconds: 500));
    await shot('02-nav-hidden');
    server.send('/home', {'stage': 'a', 'type': 'navVisible', 'visible': true});
    await until(navShown, '네비 복귀');

    // 4) openPhotoViewer → 전체화면 뷰어, 닫으면 탭으로 돌아온다.
    await call('/home', 'p1', 'openPhotoViewer', {
      'urls': [
        'http://localhost:3199/img/a.png',
        'http://localhost:3199/img/b.png',
      ],
      'index': 1,
    });
    await until(
      () => find.byType(CommunityPhotoViewer).evaluate().isNotEmpty,
      '사진 뷰어',
    );
    await tester.pump(const Duration(milliseconds: 500));
    await shot('03-photo-viewer');
    Navigator.of(tester.element(find.byType(CommunityPhotoViewer))).pop();
    await until(
      () => find.byType(CommunityPhotoViewer).evaluate().isEmpty,
      '사진 뷰어 닫힘',
    );

    // 5) navigate('guide') → 네이티브 가이드 화면, 닫으면 돌아온다.
    server.send('/home', {'stage': 'a', 'type': 'navigate', 'route': 'guide'});
    await until(() => find.byType(GuideScreen).evaluate().isNotEmpty, '가이드 화면');
    await tester.pump(const Duration(milliseconds: 800));
    await shot('04-guide-native');
    Navigator.of(tester.element(find.byType(GuideScreen))).pop();
    await until(() => find.byType(GuideScreen).evaluate().isEmpty, '가이드 닫힘');

    // 6) 언어 — setPref(appLanguage) 뒤 새로 여는 웹뷰는 warding_lang 쿠키를 들고 간다.
    final lang = await call('/home', 'lang', 'setPref', {
      'key': 'appLanguage',
      'value': 'en',
    });
    expect(lang['ok'], isTrue);
    unawaited(
      Navigator.of(tester.element(find.byType(Scaffold).first)).push(
        MaterialPageRoute<void>(
          builder: (_) => const WebViewScreen(route: accountSettingRoute),
        ),
      ),
    );
    await until(
      () => server.pageRequests.any((r) => r.path == '/account-setting'),
      '/account-setting 요청',
    );
    final acct = server.pageRequests.firstWhere(
      (r) => r.path == '/account-setting',
    );
    expect(acct.cookie, contains('warding_lang=en'));
    expect(acct.cookie, contains('warding_jwt='));
    await until(
      () => got('/account-setting', (m) => m['type'] == 'env') != null,
      '계정 설정 env',
    );
    await shot('05-push-webview');
    // 언어를 되돌리고 push 화면을 닫는다.
    final back = await call('/account-setting', 'lang-back', 'getPref', {
      'key': 'appLanguage',
    });
    expect(back['value'], 'en');
    await call('/home', 'lang-ko', 'setPref', {
      'key': 'appLanguage',
      'value': 'ko',
    });
    Navigator.of(tester.element(find.byType(WebViewScreen).last)).pop();
    await until(
      () => find.byType(AppBottomNav).evaluate().isNotEmpty,
      '탭으로 복귀',
    );

    // 7) 리프레시 토큰 무효(401) — 로그인 화면, 저장 토큰 삭제.
    server.refreshStatus = 401;
    server.send('/home', {
      'stage': 'c',
      'id': 'dead',
      'method': 'refreshAuth',
      'serverRejected': true,
    });
    final l = AppLocalizations.of(tester.element(find.byType(Scaffold).first))!;
    await until(
      () => find.text(l.kakaoLogin).evaluate().isNotEmpty,
      '로그인 화면',
      seconds: 30,
    );
    expect(await secureStorage.read(key: 'jwt'), isNull);
    await tester.pump(const Duration(seconds: 1));
    await shot('06-login-after-dead-refresh');
  });
}
