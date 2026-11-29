import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/bridge/webview_tab_screen.dart';
import 'package:warding/app/navigation/main_tab_shell.dart';
import 'package:warding/app/navigation/tab_navigation.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';
import 'package:warding/core/util/tab_route.dart';
import 'package:warding/l10n/app_localizations.dart';

/// 하단 네비를 탭 화면 밖 공통 셸로 올린 구조의 회귀 테스트.
///
/// 웹뷰는 플랫폼뷰라 테스트에서 만들 수 없으므로 [MainTabShell.debugBodyBuilder] 로 가짜 본문을 끼운다.
/// 셸·바·스택 정리·계측 규칙만 본다.
void main() {
  setUp(() {
    MainTabShell.debugBodyBuilder = (tab, hooks) =>
        Center(key: ValueKey('body-${tab.name}'), child: Text(tab.name));
    AnalyticsRouteObserver.instance.overridePrevPage(null);
  });
  tearDown(() => MainTabShell.debugBodyBuilder = null);

  Future<GlobalKey<NavigatorState>> pumpApp(
    WidgetTester tester, {
    AppNavTab initial = AppNavTab.home,
  }) async {
    final key = GlobalKey<NavigatorState>();
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        navigatorKey: key,
        navigatorObservers: [AnalyticsRouteObserver.instance],
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        locale: const Locale('ko'),
        home: const SizedBox.shrink(),
      ),
    );
    key.currentState!.push(
      tabRoute(
        MainTabShell(initialTab: initial),
        name: analyticsPageOfTab(initial),
      ),
    );
    await tester.pumpAndSettle();
    return key;
  }

  Finder pill() => find.byKey(const ValueKey('nav-pill'));

  // 네비 아이콘 탭: 순서 home, schedule, community, mypage.
  Future<void> tapNav(WidgetTester tester, int index) async {
    await tester.tap(
      find
          .descendant(
            of: find.byType(AppBottomNav),
            matching: find.byType(GestureDetector),
          )
          .at(index),
    );
  }

  testWidgets('바는 셸에 하나만 있고 탭을 눌러도 라우트는 늘지 않는다', (tester) async {
    final nav = await pumpApp(tester);
    expect(find.byType(AppBottomNav), findsOneWidget);

    var routes = 0;
    nav.currentState!.popUntil((r) {
      routes++;
      return true;
    });
    expect(routes, 1);

    await tapNav(tester, 2); // 커뮤니티
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('body-community')), findsOneWidget);
    expect(find.byKey(const ValueKey('body-home')), findsNothing);
    expect(find.byType(AppBottomNav), findsOneWidget);
    expect(TabShellController.instance.currentTab, AppNavTab.community);
    expect(
      AnalyticsRouteObserver.instance.currentPage,
      AnalyticsPage.community,
    );
  });

  testWidgets('탭을 바꾸면 pill 이 이전 위치에서 새 위치로 옮겨 간다(중간 프레임)', (tester) async {
    await pumpApp(tester); // 홈 활성
    final before = tester.getTopLeft(pill()).dx;

    await tapNav(tester, 3); // 마이페이지
    await tester.pump(); // 전환 시작
    await tester.pump(const Duration(milliseconds: 100)); // 중간 프레임
    final mid = tester.getTopLeft(pill()).dx;

    await tester.pumpAndSettle();
    final after = tester.getTopLeft(pill()).dx;

    expect(after, greaterThan(before));
    expect(mid, greaterThan(before), reason: '이미 출발했다');
    expect(mid, lessThan(after), reason: '아직 도착하지 않았다');
  });

  testWidgets('같은 탭을 다시 누르면 pill 도 본문도 그대로다', (tester) async {
    await pumpApp(tester);
    final before = tester.getRect(pill());

    await tapNav(tester, 0); // 홈 재탭
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));

    expect(tester.getRect(pill()), before);
    expect(tester.hasRunningAnimations, isFalse);
    expect(TabShellController.instance.currentTab, AppNavTab.home);
    expect(AnalyticsRouteObserver.instance.currentPage, AnalyticsPage.home);
  });

  testWidgets('탭 밖 화면에서 탭 전환을 요청하면 스택을 셸까지 되돌린다', (tester) async {
    final nav = await pumpApp(tester);

    // 상세처럼 셸 위에 화면을 두 겹 얹는다.
    late BuildContext detailContext;
    nav.currentState!.push(
      analyticsRoute(AnalyticsPage.postDetail, (_) => const Text('detail1')),
    );
    await tester.pumpAndSettle();
    nav.currentState!.push(
      analyticsRoute(AnalyticsPage.postDetail, (c) {
        detailContext = c;
        return const Text('detail2');
      }),
    );
    await tester.pumpAndSettle();
    expect(find.text('detail2'), findsOneWidget);

    replaceWithTabScreen(detailContext, AppNavTab.schedule);
    await tester.pumpAndSettle();

    expect(find.text('detail1'), findsNothing);
    expect(find.text('detail2'), findsNothing);
    expect(find.byKey(const ValueKey('body-schedule')), findsOneWidget);
    expect(TabShellController.instance.currentTab, AppNavTab.schedule);
    expect(AnalyticsRouteObserver.instance.currentPage, AnalyticsPage.schedule);
    // 셸 한 겹만 남는다.
    var routes = 0;
    nav.currentState!.popUntil((r) {
      routes++;
      return true;
    });
    expect(routes, 1);
  });

  testWidgets('셸 위 상세가 닫혀 돌아오면 셸의 지금 탭이 기록된다', (tester) async {
    final nav = await pumpApp(tester);
    await tapNav(tester, 2); // 커뮤니티
    await tester.pumpAndSettle();

    nav.currentState!.push(
      analyticsRoute(AnalyticsPage.postDetail, (_) => const Text('detail')),
    );
    await tester.pumpAndSettle();
    expect(
      AnalyticsRouteObserver.instance.currentPage,
      AnalyticsPage.postDetail,
    );

    nav.currentState!.pop();
    await tester.pumpAndSettle();

    // 셸 라우트 설정에 박힌 진입 탭(home)이 아니라 지금 탭이다.
    expect(
      AnalyticsRouteObserver.instance.currentPage,
      AnalyticsPage.community,
    );
  });

  testWidgets('셸이 없으면 탭 전환 요청이 셸을 만든다', (tester) async {
    final key = GlobalKey<NavigatorState>();
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        navigatorKey: key,
        navigatorObservers: [AnalyticsRouteObserver.instance],
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        locale: const Locale('ko'),
        home: const Text('native'),
      ),
    );
    expect(TabShellController.instance.isAttached, isFalse);

    showTab(key.currentState!, AppNavTab.community);
    await tester.pumpAndSettle();

    expect(find.text('native'), findsNothing);
    expect(find.byKey(const ValueKey('body-community')), findsOneWidget);
    expect(TabShellController.instance.currentTab, AppNavTab.community);
  });

  testWidgets('웹 시트가 열리면 네비가 숨고, 탭을 바꾸면 다시 나타난다', (tester) async {
    late TabShellHooks hooks;
    MainTabShell.debugBodyBuilder = (tab, h) {
      hooks = h;
      return Text(tab.name);
    };
    await pumpApp(tester);

    hooks.onNavVisible(false);
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<IgnorePointer>(
            find
                .ancestor(
                  of: find.byType(AppBottomNav),
                  matching: find.byType(IgnorePointer),
                )
                .first,
          )
          .ignoring,
      isTrue,
    );

    TabShellController.instance.select(AppNavTab.community);
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<IgnorePointer>(
            find
                .ancestor(
                  of: find.byType(AppBottomNav),
                  matching: find.byType(IgnorePointer),
                )
                .first,
          )
          .ignoring,
      isFalse,
    );
  });
}
