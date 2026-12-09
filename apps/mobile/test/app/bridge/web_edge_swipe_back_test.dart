import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:warding/app/bridge/web_edge_swipe_back.dart';

Widget _host(VoidCallback onSwipeBack) => Directionality(
  textDirection: TextDirection.ltr,
  child: Stack(
    children: [
      const SizedBox.expand(),
      WebEdgeSwipeBack(onSwipeBack: onSwipeBack),
    ],
  ),
);

void main() {
  group('WebEdgeSwipeBack', () {
    testWidgets(
      'iOS 에서 왼쪽 가장자리를 충분히 오른쪽으로 끌면 한 번만 호출한다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(() => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await gesture.moveBy(const Offset(30, 0));
        expect(calls, 0);
        await gesture.moveBy(const Offset(40, 0));
        await gesture.moveBy(const Offset(40, 0));
        await gesture.up();

        expect(calls, 1);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '세로로 더 많이 움직이면 호출하지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(() => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await gesture.moveBy(const Offset(60, 120));
        await gesture.up();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      '가장자리 밖에서 시작한 드래그는 받지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(() => calls += 1));

        final gesture = await tester.startGesture(const Offset(200, 300));
        await gesture.moveBy(const Offset(120, 0));
        await gesture.up();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.iOS),
    );

    testWidgets(
      'Android 에서는 아무것도 그리지 않는다',
      (tester) async {
        var calls = 0;
        await tester.pumpWidget(_host(() => calls += 1));

        final gesture = await tester.startGesture(const Offset(5, 300));
        await gesture.moveBy(const Offset(120, 0));
        await gesture.up();

        expect(calls, 0);
      },
      variant: TargetPlatformVariant.only(TargetPlatform.android),
    );
  });
}
