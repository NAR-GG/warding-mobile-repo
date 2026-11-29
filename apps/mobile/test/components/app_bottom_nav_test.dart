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

  test('하단 네비는 시안 순서(홈·경기·내 선수·커뮤니티·마이페이지) 5개다', () {
    expect(AppBottomNav.visibleTabCount, 5);
  });

  // 탭이 5개라 바 폭(335)이 빠듯하다. 활성 칸은 라벨만큼 넓어지고 나머지는 40 으로 고정이라, 어느
  // 탭이 활성이든 칸이 바 안쪽(311*scale)을 넘으면 안 된다. 탭마다·세 폭마다 밟는다.
  // 마이페이지(ko 가장 긴 라벨)와 My Players(en 가장 긴 라벨)가 최악이다.
  for (final locale in ['ko', 'en']) {
    for (final width in [320.0, 375.0, 430.0]) {
      for (final tab in AppNavTab.values.where(
        (t) => t != AppNavTab.matchList && t != AppNavTab.subscription,
      )) {
        testWidgets('[$locale] 폭 $width · 활성 ${tab.name}: overflow 없이 들어가고 칸이 바 안에 있다', (
          tester,
        ) async {
          await tester.pumpWidget(
            MediaQuery(
              data: MediaQueryData(size: Size(width, 800)),
              child: MaterialApp(
                localizationsDelegates: AppLocalizations.localizationsDelegates,
                supportedLocales: AppLocalizations.supportedLocales,
                locale: Locale(locale),
                home: Scaffold(
                  body: AppBottomNav(currentTab: tab, onTabSelected: (_) {}),
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();

          expect(
            tester.takeException(),
            isNull,
            reason: '폭 $width 에서 RenderFlex overflow 가 나면 안 된다',
          );

          // 칸 5개가 겹치지 않고 바 폭 안(335*scale)에 있다.
          final scale = width.clamp(320.0, 430.0) / 375;
          final bar = tester.getRect(find.byType(BackdropFilter));
          final cells = find
              .descendant(
                of: find.byType(AppBottomNav),
                matching: find.byType(GestureDetector),
              )
              .evaluate()
              .map((e) => tester.getRect(find.byWidget(e.widget)))
              .toList();
          expect(cells, hasLength(5));
          for (var i = 0; i < cells.length; i++) {
            expect(cells[i].left, greaterThanOrEqualTo(bar.left - 0.01));
            expect(cells[i].right, lessThanOrEqualTo(bar.right + 0.01));
            if (i > 0) {
              expect(
                cells[i].left,
                greaterThanOrEqualTo(cells[i - 1].right - 0.01),
                reason: '칸 $i 가 앞 칸과 겹친다',
              );
            }
          }
          expect(bar.width, closeTo(335 * scale, 0.5));
        });
      }
    }
  }

  testWidgets('탭을 누르면 콜백이 선택된 탭으로 불린다', (tester) async {
    final tapped = <AppNavTab>[];
    await tester.pumpWidget(
      wrap(
        AppBottomNav(currentTab: AppNavTab.schedule, onTabSelected: tapped.add),
      ),
    );
    await tester.pumpAndSettle();

    // 활성 탭(경기일정)이 아닌 마지막 아이콘(마이페이지)의 hit target 을 누른다.
    await tester.tap(find.byType(SvgPicture).last);
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(tapped, [AppNavTab.mypage]);
  });

  testWidgets('세 번째 칸은 내 선수 탭이다', (tester) async {
    final tapped = <AppNavTab>[];
    await tester.pumpWidget(
      wrap(AppBottomNav(currentTab: AppNavTab.home, onTabSelected: tapped.add)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byType(SvgPicture).at(2));
    await tester.pumpAndSettle();

    expect(tapped, [AppNavTab.myPlayer]);
  });

  testWidgets('내 선수가 활성이면 라벨이 나온다', (tester) async {
    await tester.pumpWidget(
      wrap(AppBottomNav(currentTab: AppNavTab.myPlayer, onTabSelected: (_) {})),
    );
    await tester.pumpAndSettle();
    expect(find.text('내 선수'), findsOneWidget);
  });

  testWidgets('네비에 실제 0 크기 제약이 걸려도 예외 없이 그려진다', (tester) async {
    // 전환 애니메이션 중간처럼 면적이 없는 프레임을 흉내 낸다. 부모가 0x0 을 강제하면
    // 네비(고정 335x72)도 0 으로 눌린다. 가장 긴 라벨(마이페이지)을 활성으로 둬
    // 최악의 경우를 밟는다.
    await tester.pumpWidget(
      wrap(
        SizedBox(
          width: 0,
          height: 0,
          child: AppBottomNav(
            currentTab: AppNavTab.mypage,
            onTabSelected: (_) {},
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.getSize(find.byType(AppBottomNav)), Size.zero);
    expect(
      tester.takeException(),
      isNull,
      reason: '면적 0 프레임에서 유리 바탕이 죽으면 안 된다',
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
