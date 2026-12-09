import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:warding/core/config/secure_storage.dart';
import 'package:warding_i18n/app_localizations.dart';
import 'package:warding/main.dart' as app;

/// 비로그인 스모크 — 토큰이 없으면 스플래시 뒤 로그인 화면이 뜬다.
/// (로그인 상태 흐름은 `app_logged_in_test.dart`. 앱은 프로세스당 한 번만 띄운다.)
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('토큰 없음 — 로그인 화면(카카오·네이버)', (tester) async {
    await secureStorage.delete(key: 'jwt');
    await secureStorage.delete(key: 'refreshToken');
    app.main();
    await tester.pumpAndSettle(const Duration(seconds: 10));
    final l = AppLocalizations.of(tester.element(find.byType(Scaffold).first))!;
    expect(find.text(l.kakaoLogin), findsOneWidget);
    expect(find.text(l.naverLogin), findsOneWidget);
  });
}
