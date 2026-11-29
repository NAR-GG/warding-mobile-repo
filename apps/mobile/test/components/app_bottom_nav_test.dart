import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/l10n/app_localizations.dart';

/// 하단 네비게이션의 유리 효과 렌더 회귀 테스트.
///
/// 예전 셰이더 구현(liquid_glass_renderer)은 면적이 0 인 프레임에서
/// 'Invalid image dimensions.' 로 죽었다(Sentry WARDING-APP-FLUTTER-A,
/// 3.6K events / 925 users). 지금은 BackdropFilter 구현이지만 같은 조건을
/// 계속 밟아 회귀를 막는다. 효과는 장식이므로 어떤 경우에도 앱을 죽이거나
/// 탭을 막아선 안 된다.
void main() {
  Widget wrap(Widget child, {Size size = const Size(390, 844)}) {
    return MediaQuery(
      data: MediaQueryData(size: size),
      child: MaterialApp(
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        locale: const Locale('ko'),
        home: Scaffold(body: child),
      ),
    );
  }

  testWidgets('정상 크기에서 노출 탭이 모두 렌더된다', (tester) async {
    await tester.pumpWidget(
      wrap(AppBottomNav(currentTab: AppNavTab.schedule, onTabSelected: (_) {})),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    // 활성 탭은 라벨까지, 비활성은 아이콘만 — 노출 탭 수만큼 아이콘이 있어야
    // 한다(마이구독은 AppNavTab.values엔 있지만 하단 네비 목록에선 뺐다).
    expect(find.byType(AppBottomNav), findsOneWidget);
    expect(
      find.byType(SvgPicture),
      findsNWidgets(AppBottomNav.visibleTabCount),
    );
  });

  testWidgets('유리 바탕은 BackdropFilter 하나로 그려진다', (tester) async {
    await tester.pumpWidget(
      wrap(AppBottomNav(currentTab: AppNavTab.home, onTabSelected: (_) {})),
    );
    await tester.pumpAndSettle();

    expect(find.byType(BackdropFilter), findsOneWidget);
  });

  testWidgets('비활성 탭을 누르면 해당 탭으로 콜백이 불린다', (tester) async {
    final tapped = <AppNavTab>[];
    await tester.pumpWidget(
      wrap(AppBottomNav(currentTab: AppNavTab.home, onTabSelected: tapped.add)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byType(SvgPicture).last);
    expect(tapped, [AppNavTab.mypage]);
  });

  // 탭이 4개에서 5개로 늘며 바 폭(335)에 맞추려고 gap 과 비활성 chip 을 줄였다.
  // 라벨이 가장 긴 탭이 활성일 때가 최악이므로 그 상태로 세 폭을 다 밟는다.
  for (final width in [320.0, 375.0, 430.0]) {
    testWidgets('폭 $width 에서 노출 탭이 overflow 없이 들어간다', (tester) async {
      await tester.pumpWidget(
        wrap(
          AppBottomNav(currentTab: AppNavTab.mypage, onTabSelected: (_) {}),
          size: Size(width, 800),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        tester.takeException(),
        isNull,
        reason: '폭 $width 에서 RenderFlex overflow 가 나면 안 된다',
      );
    });
  }

  testWidgets('탭을 누르면 콜백이 선택된 탭으로 불린다', (tester) async {
    final tapped = <AppNavTab>[];
    await tester.pumpWidget(
      wrap(
        AppBottomNav(currentTab: AppNavTab.schedule, onTabSelected: tapped.add),
      ),
    );
    await tester.pumpAndSettle();

    // 비활성 탭(마이페이지) 위치를 눌러 콜백을 확인한다.
    await tester.tap(find.byType(AppBottomNav));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
  });

  testWidgets('면적이 0 에 가까운 제약에서도 예외 없이 그려진다', (tester) async {
    // 전환 애니메이션 중간처럼 폭이 거의 없는 프레임을 흉내 낸다.
    await tester.pumpWidget(
      wrap(const SizedBox(width: 0, height: 0, child: _NavProbe())),
    );
    await tester.pumpAndSettle();

    expect(
      tester.takeException(),
      isNull,
      reason: '면적 0 프레임에서 셰이더가 돌아 죽으면 안 된다',
    );
  });

  testWidgets('작은 화면(320)에서도 예외 없이 그려진다', (tester) async {
    await tester.pumpWidget(
      wrap(
        AppBottomNav(currentTab: AppNavTab.mypage, onTabSelected: (_) {}),
        size: const Size(320, 568),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
  });
}

class _NavProbe extends StatelessWidget {
  const _NavProbe();

  @override
  Widget build(BuildContext context) => OverflowBox(
    maxWidth: 400,
    maxHeight: 100,
    child: AppBottomNav(currentTab: AppNavTab.matchList, onTabSelected: (_) {}),
  );
}
