import 'package:flutter_test/flutter_test.dart';

import 'package:warding/core/ui/app_bottom_nav.dart';

/// 웹 스크롤 위치(`y`)로 하단 네비 축소를 정하는 규칙 — 네이티브 스크롤 알림과 같다.
void main() {
  late BottomNavShrinkController c;

  setUp(() => c = BottomNavShrinkController());
  tearDown(() => c.dispose());

  test('아래로 12px 이상 누적하면 줄고, 위로 12px 이상이면 돌아온다', () {
    c.handleScrollY(100); // 첫 값은 기준일 뿐이다
    expect(c.compact, isFalse);
    c.handleScrollY(105);
    expect(c.compact, isFalse); // 12 미만
    c.handleScrollY(120);
    expect(c.compact, isTrue);
    c.handleScrollY(100); // 방향이 바뀌면 누적을 다시 센다
    c.handleScrollY(90);
    expect(c.compact, isFalse);
  });

  test('맨 위(y<=1)에서는 항상 원래 크기다', () {
    c.handleScrollY(50);
    c.handleScrollY(200);
    expect(c.compact, isTrue);
    c.handleScrollY(0);
    expect(c.compact, isFalse);
  });

  test('한 번에 크게 뛰는 값(점프)은 무시한다', () {
    c.handleScrollY(10);
    c.handleScrollY(14000); // 목록 앵커 복원 같은 코드 점프
    expect(c.compact, isFalse);
    c.handleScrollY(14020);
    expect(c.compact, isTrue); // 점프 뒤의 실제 스크롤은 그대로 센다
  });

  test('값이 같으면 아무 일도 없다', () {
    c.handleScrollY(100);
    c.handleScrollY(100);
    expect(c.compact, isFalse);
  });
}
