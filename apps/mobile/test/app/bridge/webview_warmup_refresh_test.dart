import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:webview_flutter/webview_flutter.dart';

class _RefreshController implements WebViewController {
  _RefreshController({this.result = true, this.throws = false});

  final Object result;
  final bool throws;
  final scripts = <String>[];
  var reloads = 0;

  @override
  Future<Object> runJavaScriptReturningResult(String javaScript) async {
    scripts.add(javaScript);
    if (throws) throw Exception('js 실패');
    return result;
  }

  @override
  Future<void> reload() async {
    reloads += 1;
  }

  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

void main() {
  setUp(WebViewWarmup.debugReset);

  final old = DateTime(2020);

  WebViewWarmup warmupWith(_RefreshController c) {
    final w = WebViewWarmup.of(AppNavTab.schedule)..debugSetController(c);
    w.debugMarkLoaded(old);
    return w;
  }

  test('함수가 있으면 reload 하지 않고 loadedAt 만 갱신한다', () async {
    final c = _RefreshController();
    final w = warmupWith(c);

    await w.refreshLoadedForTest(reload: true);

    expect(c.reloads, 0);
    expect(c.scripts.single, contains('__wardingRefresh'));
    expect(w.debugLoadedAt!.isAfter(old), isTrue);
    expect(w.debugLoaded, isTrue);
  });

  test('함수가 없으면(false) reload 로 폴백한다', () async {
    final c = _RefreshController(result: false);
    final w = warmupWith(c);

    await w.refreshLoadedForTest(reload: true);

    expect(c.reloads, 1);
    expect(w.debugLoaded, isFalse);
    expect(w.debugLoadedAt, old);
  });

  test('문자열 "false" 결과도 폴백한다', () async {
    final c = _RefreshController(result: 'false');
    final w = warmupWith(c);

    await w.refreshLoadedForTest(reload: true);

    expect(c.reloads, 1);
  });

  test('JS 가 던지면 reload 로 폴백한다', () async {
    final c = _RefreshController(throws: true);
    final w = warmupWith(c);

    await w.refreshLoadedForTest(reload: true);

    expect(c.reloads, 1);
    expect(w.debugLoaded, isFalse);
  });

  test('reload 가 꺼져 있으면 아무것도 하지 않는다', () async {
    final c = _RefreshController();
    final w = warmupWith(c);

    await w.refreshLoadedForTest(reload: false);

    expect(c.scripts, isEmpty);
    expect(c.reloads, 0);
  });

  test('staleAfter 안이면 건너뛴다', () async {
    final c = _RefreshController();
    final w = WebViewWarmup.of(AppNavTab.schedule)..debugSetController(c);
    w.debugMarkLoaded(DateTime.now());

    await w.refreshLoadedForTest(
      reload: true,
      staleAfter: const Duration(minutes: 5),
    );

    expect(c.scripts, isEmpty);
    expect(c.reloads, 0);
  });
}
