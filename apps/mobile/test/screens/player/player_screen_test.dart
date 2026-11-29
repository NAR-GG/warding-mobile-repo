import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/l10n/app_localizations.dart';
import 'package:warding/features/player/data/player_mock_source.dart';
import 'package:warding/features/player/presentation/widgets/player_solo_tab.dart';
import 'package:warding/features/player/presentation/screens/player_screen.dart';
import 'package:warding/features/player/presentation/viewmodels/player_viewmodel.dart';

Widget _app(PlayerViewModel vm) => MaterialApp(
  localizationsDelegates: AppLocalizations.localizationsDelegates,
  supportedLocales: AppLocalizations.supportedLocales,
  locale: const Locale('ko'),
  home: PlayerScreen(playerId: vm.playerId, viewModel: vm),
);

PlayerViewModel _vm(int id) => PlayerViewModel(
  playerId: id,
  source: const MockPlayerSource(),
  isLoggedIn: () async => false,
);

void main() {
  testWidgets('솔랭 중 — 큰 카드·다음 경기(단판)·솔랭 기록', (tester) async {
    tester.view.physicalSize = const Size(375, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final vm = _vm(1);
    await tester.pumpWidget(_app(vm));
    await tester.pump();
    await tester.pump();

    expect(find.byKey(PlayerScreen.liveKey), findsOneWidget);
    expect(find.text('단판'), findsOneWidget);
    expect(tester.takeException(), isNull);

    // 월즈 탭은 없고 솔랭 기록만 바로 보인다.
    expect(find.byType(PlayerSoloTab), findsOneWidget);
    // 솔랭에서 만난 선수 — 다음 경기 상대 팀(HLE)이면 태그가 붙는다.
    await tester.ensureVisible(find.byKey(PlayerSoloTab.metKey(223)));
    expect(
      find.descendant(
        of: find.byKey(PlayerSoloTab.metKey(223)),
        matching: find.text('다음 상대'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(PlayerSoloTab.metKey(2)),
        matching: find.text('다음 상대'),
      ),
      findsNothing,
    );
    // 최근 솔랭은 "더 보기"로 한 번에 전부 편다(이미 받아 둔 목록).
    await tester.ensureVisible(find.byKey(PlayerSoloTab.moreKey));
    await tester.tap(find.byKey(PlayerSoloTab.moreKey));
    await tester.pump();
    expect(find.byKey(PlayerSoloTab.moreKey), findsNothing);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    vm.dispose();
  });

  testWidgets('쉬는 중', (tester) async {
    tester.view.physicalSize = const Size(375, 2000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final vm = _vm(12);
    await tester.pumpWidget(_app(vm));
    await tester.pump();
    await tester.pump();

    expect(find.byKey(PlayerScreen.restingKey), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    vm.dispose();
  });
}
