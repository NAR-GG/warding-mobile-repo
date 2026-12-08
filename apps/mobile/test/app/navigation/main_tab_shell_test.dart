import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:warding/app/bridge/webview_tab_screen.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/app/navigation/main_tab_shell.dart';
import 'package:warding/app/navigation/tab_navigation.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/core/util/analytics_route_observer.dart';
import 'package:warding/core/util/tab_route.dart';
import 'package:warding/l10n/app_localizations.dart';

/// 하단 네비를 탭 화면 밖 공통 셸로 올린 구조의 회귀 테스트.
///
/// 웹뷰는 플랫폼뷰라 테스트에서 만들 수 없으므로 [MainTabShell.debugBodyBuilder] 로 가짜 본문을 끼운다.
/// 셸·바·스택 정리·계측 규칙만 본다.
void main() {
  /// 발사된 계측 이벤트. `Analytics.debugSink` 로 모은다.
  late List<(String, Map<String, dynamic>?)> events;

  /// 탭 본문이 마운트된 횟수(탭별). 본문의 initState 가 곧 `reloadOnEnter` 가 도는 자리다.
  late Map<AppNavTab, int> mounts;

  List<Map<String, dynamic>?> of(String name) => [
    for (final e in events)
      if (e.$1 == name) e.$2,
  ];

  setUp(() {
    events = [];
    mounts = {};
    Analytics.debugSink = (e, p) => events.add((e, p));
    MainTabShell.debugBodyBuilder = (tab, hooks) => _CountingBody(
      key: ValueKey('body-${tab.name}'),
      tab: tab,
      onMount: () => mounts[tab] = (mounts[tab] ?? 0) + 1,
    );
    AnalyticsRouteObserver.instance.overridePrevPage(null);
  });
  tearDown(() {
    MainTabShell.debugBodyBuilder = null;
    Analytics.debugSink = null;
  });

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

  // 네비 아이콘 탭: 순서 home, schedule, myPlayer, community, mypage.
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

    await tapNav(tester, 3); // 커뮤니티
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

    await tapNav(tester, 4); // 마이페이지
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
    await tapNav(tester, 3); // 커뮤니티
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

  testWidgets('탭 전환은 클릭 1회·page_view 1회를 prev_page 와 함께 찍고 본문을 한 번만 마운트한다', (tester) async {
    await pumpApp(tester); // 홈
    events.clear();
    mounts.clear();

    await tapNav(tester, 3); // 커뮤니티
    await tester.pumpAndSettle();

    expect(of(AnalyticsEvent.bottomNavTabClick), [
      {
        AnalyticsProp.locationPage: 'home',
        AnalyticsProp.locationSection: AnalyticsSection.navigationBottom,
        AnalyticsProp.tabName: 'community',
      },
    ]);
    expect(of(AnalyticsEvent.pageView), [
      {
        AnalyticsProp.locationPage: AnalyticsPage.community,
        AnalyticsProp.prevPage: AnalyticsPage.home,
      },
    ]);
    expect(mounts, {AppNavTab.community: 1}, reason: '들어올 때 한 번 — reloadOnEnter 횟수');

    await tapNav(tester, 0);
    await tester.pumpAndSettle();
    expect(mounts, {AppNavTab.community: 1}, reason: '방문한 탭은 살려 두므로 되돌아와도 다시 마운트하지 않는다');
    expect(of(AnalyticsEvent.pageView).last, {
      AnalyticsProp.locationPage: AnalyticsPage.home,
      AnalyticsProp.prevPage: AnalyticsPage.community,
    });
  });

  testWidgets('내 선수 탭(세 번째)을 누르면 pill 이 옮겨 가고 본문·계측이 그 탭으로 바뀐다', (tester) async {
    await pumpApp(tester); // 홈
    events.clear();
    final from = tester.getCenter(pill());

    await tapNav(tester, 2);
    await tester.pump(); // 전환 시작 프레임
    await tester.pump(const Duration(milliseconds: 140)); // 전환 중간
    final mid = tester.getCenter(pill());
    await tester.pumpAndSettle();
    final to = tester.getCenter(pill());

    expect(mid.dx, greaterThan(from.dx));
    expect(mid.dx, lessThan(to.dx), reason: '순간이동이 아니라 중간을 지난다');
    expect(find.byKey(const ValueKey('body-myPlayer')), findsOneWidget);
    expect(find.byKey(const ValueKey('body-home')), findsNothing);
    expect(find.byType(AppBottomNav), findsOneWidget);
    expect(TabShellController.instance.currentTab, AppNavTab.myPlayer);
    expect(AnalyticsRouteObserver.instance.currentPage, 'my_player');
    expect(of(AnalyticsEvent.bottomNavTabClick), [
      {
        AnalyticsProp.locationPage: 'home',
        AnalyticsProp.locationSection: AnalyticsSection.navigationBottom,
        AnalyticsProp.tabName: 'my_player',
      },
    ]);
    expect(of(AnalyticsEvent.pageView), [
      {
        AnalyticsProp.locationPage: 'my_player',
        AnalyticsProp.prevPage: AnalyticsPage.home,
      },
    ]);
  });

  testWidgets('내 선수 탭 재탭은 클릭만 찍고 location_page == tab_name 이다', (tester) async {
    await pumpApp(tester, initial: AppNavTab.myPlayer);
    events.clear();
    mounts.clear();

    await tapNav(tester, 2);
    await tester.pumpAndSettle();

    expect(of(AnalyticsEvent.bottomNavTabClick), [
      {
        AnalyticsProp.locationPage: 'my_player',
        AnalyticsProp.locationSection: AnalyticsSection.navigationBottom,
        AnalyticsProp.tabName: 'my_player',
      },
    ]);
    expect(of(AnalyticsEvent.pageView), isEmpty);
    expect(mounts, isEmpty);
  });

  test('모든 탭의 page_view 이름은 tab_name(analyticsValue)과 같다 — 재탭 판별 규칙', () {
    for (final tab in AppNavTab.values) {
      final normalized = normalizeTab(tab);
      expect(
        analyticsPageOfTab(normalized),
        normalized.analyticsValue,
        reason: '$tab',
      );
    }
  });

  testWidgets('같은 탭 재탭은 클릭만 찍고(location_page == tab_name) page_view·마운트는 없다', (tester) async {
    await pumpApp(tester);
    events.clear();
    mounts.clear();

    await tapNav(tester, 0);
    await tester.pumpAndSettle();

    expect(of(AnalyticsEvent.bottomNavTabClick), [
      {
        AnalyticsProp.locationPage: 'home',
        AnalyticsProp.locationSection: AnalyticsSection.navigationBottom,
        AnalyticsProp.tabName: 'home',
      },
    ]);
    expect(of(AnalyticsEvent.pageView), isEmpty);
    expect(mounts, isEmpty);
  });

  testWidgets('탭 밖에서 건너오면 클릭 없이 page_view 1회(prev_page=떠난 화면)이고 본문은 새로 마운트된다', (tester) async {
    final nav = await pumpApp(tester); // 홈
    late BuildContext detailContext;
    nav.currentState!.push(
      analyticsRoute(AnalyticsPage.postDetail, (c) {
        detailContext = c;
        return const Text('detail');
      }),
    );
    await tester.pumpAndSettle();
    events.clear();
    mounts.clear();

    // 같은 탭(홈)으로 건너온다 — 예전 pushReplacement 처럼 본문을 새로 연다.
    replaceWithTabScreen(detailContext, AppNavTab.home);
    await tester.pumpAndSettle();

    expect(of(AnalyticsEvent.bottomNavTabClick), isEmpty);
    expect(of(AnalyticsEvent.pageView), [
      {
        AnalyticsProp.locationPage: AnalyticsPage.home,
        AnalyticsProp.prevPage: AnalyticsPage.postDetail,
      },
    ], reason: '스택을 되돌리는 중간 pop 이 복귀 page_view 를 내면 안 된다');
    expect(mounts, {AppNavTab.home: 1});
  });

  reloadOnEnterTests();

  testWidgets('resetToHome 은 떠 있는 셸을 재사용하고 새 셸을 만들지 않는다', (tester) async {
    final nav = await pumpApp(tester);
    await tapNav(tester, 3); // 커뮤니티
    await tester.pumpAndSettle();
    late BuildContext ctx;
    nav.currentState!.push(
      analyticsRoute(AnalyticsPage.postDetail, (c) {
        ctx = c;
        return const Text('detail');
      }),
    );
    await tester.pumpAndSettle();
    final shellRoute = TabShellController.instance.route;

    resetToHome(ctx, prevPage: AnalyticsPage.login);
    await tester.pumpAndSettle();

    expect(find.byType(MainTabShell), findsOneWidget);
    expect(TabShellController.instance.route, same(shellRoute));
    expect(TabShellController.instance.currentTab, AppNavTab.home);
    expect(find.text('detail'), findsNothing);
  });
}

class _CountingBody extends StatefulWidget {
  const _CountingBody({super.key, required this.tab, required this.onMount});

  final AppNavTab tab;
  final VoidCallback onMount;

  @override
  State<_CountingBody> createState() => _CountingBodyState();
}

class _CountingBodyState extends State<_CountingBody> {
  @override
  void initState() {
    super.initState();
    widget.onMount();
  }

  @override
  Widget build(BuildContext context) => Center(child: Text(widget.tab.name));
}

class _FakeWebController implements WebViewController {
  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

/// 실제 `WebViewTabScreen` 을 셸 안에 마운트하고, 진입 때 `WebViewWarmup.enter(reload)` 가 정확히
/// 몇 번·어떤 값으로 불리는지 본다. 웹뷰(플랫폼뷰)와 인증 저장소는 대역으로 바꾼다.
void reloadOnEnterTests() {
  group('reloadOnEnter(WebViewWarmup.enter 호출)', () {
    late List<(AppNavTab, bool)> enters;

    setUp(() {
      WebViewWarmup.debugReset();
      enters = [];
      // 탭마다 가짜 컨트롤러를 미리 끼워 두면 warm() 이 웹뷰를 만들지 않는다.
      for (final t in [
        AppNavTab.home,
        AppNavTab.schedule,
        AppNavTab.myPlayer,
        AppNavTab.community,
        AppNavTab.subscription,
        AppNavTab.mypage,
      ]) {
        WebViewWarmup.of(t).debugSetController(_FakeWebController());
      }
      WebViewWarmup.debugEnterOverride = (w, {required reload}) async =>
          enters.add((w.tab, reload));
      WebViewTabScreen.debugWebViewBuilder = (_) =>
          const SizedBox.expand(key: ValueKey('fake-web'));
      MainTabShell.debugBodyBuilder = null; // 실제 WebViewTabScreen 을 쓴다
    });

    tearDown(() {
      WebViewWarmup.debugReset();
      WebViewTabScreen.debugWebViewBuilder = null;
    });

    Future<void> settle(WidgetTester tester) async {
      // 로딩 스피너가 무한 애니메이션이라 pumpAndSettle 을 못 쓴다.
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
    }

    Future<GlobalKey<NavigatorState>> pumpShell(WidgetTester tester) async {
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
        tabRoute(const MainTabShell(), name: AnalyticsPage.home),
      );
      await settle(tester);
      return key;
    }

    Future<void> tapNav(WidgetTester tester, int index) async {
      await tester.tap(
        find
            .descendant(
              of: find.byType(AppBottomNav),
              matching: find.byType(GestureDetector),
            )
            .at(index),
      );
      await settle(tester);
    }

    testWidgets('쿼리를 실은 탭 전환은 그 탭을 그 주소로 새로 열고 재진입 갱신은 건너뛴다', (tester) async {
      final opened = <(AppNavTab, Map<String, String>)>[];
      WebViewWarmup.debugOpenWithOverride = (w, q) async =>
          opened.add((w.tab, q));
      final nav = await pumpShell(tester);
      // 이미 마운트된 탭으로 돌아오는 경로(첫 마운트는 탭 화면이 스스로 enter 를 한 번 부른다).
      showTab(nav.currentState!, AppNavTab.myPlayer);
      await settle(tester);
      showTab(nav.currentState!, AppNavTab.home);
      await settle(tester);
      enters.clear();

      showTab(nav.currentState!, AppNavTab.myPlayer, query: {'id': '7'});
      await settle(tester);

      expect(TabShellController.instance.currentTab, AppNavTab.myPlayer);
      expect(opened, hasLength(1));
      expect(opened.single.$1, AppNavTab.myPlayer);
      expect(opened.single.$2, {'id': '7'});
      expect(
        enters.where((e) => e.$1 == AppNavTab.myPlayer),
        isEmpty,
        reason: '새로 연 문서를 재진입 갱신이 또 받으면 안 된다',
      );
    });

    testWidgets('쿼리가 없으면 openWith 를 부르지 않고 기존처럼 재진입 갱신을 한다', (tester) async {
      final opened = <(AppNavTab, Map<String, String>)>[];
      WebViewWarmup.debugOpenWithOverride = (w, q) async =>
          opened.add((w.tab, q));
      final nav = await pumpShell(tester);
      showTab(nav.currentState!, AppNavTab.myPlayer);
      await settle(tester);
      showTab(nav.currentState!, AppNavTab.home);
      await settle(tester);
      enters.clear();

      showTab(nav.currentState!, AppNavTab.myPlayer);
      await settle(tester);

      expect(opened, isEmpty);
      expect(enters.map((e) => e.$1), contains(AppNavTab.myPlayer));
    });

    testWidgets('진입 때마다 정확히 한 번, 탭별 reload 값으로 부른다', (tester) async {
      await pumpShell(tester);
      expect(enters, [(AppNavTab.home, false)], reason: '홈은 웹이 가시성으로 스스로 갱신한다');

      await tapNav(tester, 3); // 커뮤니티
      expect(enters.last, (AppNavTab.community, false));
      expect(enters.length, 2);

      await tapNav(tester, 1); // 일정
      expect(enters.last, (AppNavTab.schedule, true));

      await tapNav(tester, 4); // 마이페이지
      expect(enters.last, (AppNavTab.mypage, false));

      // 재진입도 한 번이다(들어올 때마다).
      await tapNav(tester, 0); // 홈
      expect(enters.last, (AppNavTab.home, false));
      expect(enters.length, 5);
    });

    testWidgets('내 선수 탭은 웹이 스스로 갱신하므로 reload=false', (tester) async {
      await pumpShell(tester);
      enters.clear();

      await tapNav(tester, 2); // 내 선수
      expect(enters, [(AppNavTab.myPlayer, false)]);
    });

    testWidgets('같은 탭 재탭은 enter 를 부르지 않는다', (tester) async {
      await pumpShell(tester);
      enters.clear();

      await tapNav(tester, 0); // 홈 재탭
      expect(enters, isEmpty);
    });

    testWidgets('탭 밖에서 같은 탭으로 건너오면 enter 가 정확히 한 번 더 불린다', (tester) async {
      final nav = await pumpShell(tester);
      late BuildContext ctx;
      nav.currentState!.push(
        analyticsRoute(AnalyticsPage.postDetail, (c) {
          ctx = c;
          return const Text('detail');
        }),
      );
      await settle(tester);
      enters.clear();

      replaceWithTabScreen(ctx, AppNavTab.home);
      await settle(tester);

      expect(enters, [(AppNavTab.home, false)]);
    });
  });
}
