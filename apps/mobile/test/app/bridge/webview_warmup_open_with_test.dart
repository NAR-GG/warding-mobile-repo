import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';

void main() {
  setUp(WebViewWarmup.debugReset);
  tearDown(WebViewWarmup.debugReset);

  group('탭 주소 + 쿼리', () {
    test('쿼리가 없거나 비어 있으면 탭의 고정 주소 그대로다', () {
      final w = WebViewWarmup.of(AppNavTab.myPlayer);
      expect(w.debugUrlWith(null), endsWith('/my-player'));
      expect(w.debugUrlWith(const {}), endsWith('/my-player'));
    });

    test('쿼리를 붙인다 — /my-player?id=7', () {
      final w = WebViewWarmup.of(AppNavTab.myPlayer);
      expect(w.debugUrlWith({'id': '7'}), endsWith('/my-player?id=7'));
    });

    test('키·값은 URL 인코딩한다', () {
      final w = WebViewWarmup.of(AppNavTab.myPlayer);
      final url = w.debugUrlWith({'a b': 'x&y=1'});
      expect(url, endsWith('/my-player?a+b=x%26y%3D1'));
    });
  });
}
