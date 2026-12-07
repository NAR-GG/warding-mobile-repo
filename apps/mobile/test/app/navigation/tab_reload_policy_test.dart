import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/navigation/tab_reload_policy.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';

void main() {
  test('일정·경기·마이 구독만 들어올 때 문서를 다시 받는다', () {
    expect(reloadOnEnter(AppNavTab.schedule), isTrue);
    expect(reloadOnEnter(AppNavTab.matchList), isTrue);
    expect(reloadOnEnter(AppNavTab.subscription), isTrue);
    expect(reloadOnEnter(AppNavTab.home), isFalse);
    expect(reloadOnEnter(AppNavTab.myPlayer), isFalse);
    expect(reloadOnEnter(AppNavTab.community), isFalse);
    expect(reloadOnEnter(AppNavTab.mypage), isFalse);
  });

  test('일정·경기만 30초 유예를 둔다', () {
    expect(kReloadStaleAfter, const Duration(seconds: 30));
    expect(reloadStaleAfter(AppNavTab.schedule), kReloadStaleAfter);
    expect(reloadStaleAfter(AppNavTab.matchList), kReloadStaleAfter);
    for (final tab in [
      AppNavTab.home,
      AppNavTab.myPlayer,
      AppNavTab.community,
      AppNavTab.subscription,
      AppNavTab.mypage,
    ]) {
      expect(reloadStaleAfter(tab), isNull, reason: tab.name);
    }
  });
}
