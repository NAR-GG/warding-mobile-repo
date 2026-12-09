import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/bridge/web_edge_swipe_back.dart';

const _pageKey = Key('page');

Widget _host({required VoidCallback onSwipeBack, bool canBack = true}) =>
    Directionality(
      textDirection: TextDirection.ltr,
      child: WebEdgeSwipeBack(
        canSwipeBack: () async => canBack,
        onSwipeBack: () async => onSwipeBack(),
        child: const SizedBox.expand(key: _pageKey),
      ),
    );

double _pageX(WidgetTester tester) =>
    tester.getTopLeft(find.byKey(_pageKey)).dx;

void main() {
  group('WebEdgeSwipeBack', () {
    testWidgets(
      'iOS 에서 화면이 손가락을 따라오고, 충분히 끌고 놓으면 한 번만 뒤로 간다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(onSwipeBack: () => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await tester.pump();
        await gesture.moveBy(const Offset(20, 0));
        await gesture.moveBy(const Offset(100, 0));
        await tester.pump();
        expect(_pageX(tester), greaterThan(100), reason: '손가락을 따라 밀려야 한다');
        expect(calls, 0, reason: '놓기 전에는 가지 않는다');

        await gesture.moveBy(const Offset(200, 0));
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 1);
        expect(_pageX(tester), 0, reason: '뒤로 간 뒤 제자리로 돌아온다');
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '조금만 끌고 천천히 놓으면 제자리로 돌아오고 뒤로 가지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(onSwipeBack: () => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await tester.pump();
        await gesture.moveBy(const Offset(40, 0));
        await tester.pump(const Duration(milliseconds: 300));
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 0);
        expect(_pageX(tester), 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '웹에 되돌아갈 곳이 없으면 밀리지도 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(
          _host(onSwipeBack: () => calls += 1, canBack: false),
        );

        final gesture = await tester.startGesture(const Offset(5, 300));
        await tester.pump();
        await gesture.moveBy(const Offset(300, 0));
        await tester.pump();
        expect(_pageX(tester), 0);
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '세로로 더 많이 움직이면 밀지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(onSwipeBack: () => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await tester.pump();
        await gesture.moveBy(const Offset(60, 120));
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '가장자리 밖에서 시작한 드래그는 받지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(onSwipeBack: () => calls += 1));

        final gesture = await tester.startGesture(const Offset(200, 300));
        await tester.pump();
        await gesture.moveBy(const Offset(300, 0));
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      'Android 에서는 자식만 그린다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(onSwipeBack: () => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await gesture.moveBy(const Offset(300, 0));
        await gesture.up();
        await tester.pumpAndSettle();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.android),
    );
  });
}
