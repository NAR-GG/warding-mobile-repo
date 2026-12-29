import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/ui/load_error.dart';
import 'package:warding_i18n/app_localizations.dart';

Widget _host(Widget child) => MaterialApp(
  locale: const Locale('ko'),
  localizationsDelegates: AppLocalizations.localizationsDelegates,
  supportedLocales: AppLocalizations.supportedLocales,
  home: Scaffold(body: child),
);

void main() {
  testWidgets('다시 시도만 있으면 닫기 버튼은 없다', (tester) async {
    var retried = 0;
    await tester.pumpWidget(
      _host(LoadError(message: '실패', onRetry: () => retried++)),
    );

    expect(find.text('실패'), findsOneWidget);
    expect(find.text('뒤로 가기'), findsNothing);

    await tester.tap(find.byType(TextButton));
    expect(retried, 1);
  });

  testWidgets('닫기 라벨과 콜백이 있으면 뒤로 가기 버튼이 나온다', (tester) async {
    var closed = 0;
    await tester.pumpWidget(
      _host(
        LoadError(
          message: '실패',
          onRetry: () {},
          closeLabel: '뒤로 가기',
          onClose: () => closed++,
        ),
      ),
    );

    await tester.tap(find.text('뒤로 가기'));
    expect(closed, 1);
  });
}
