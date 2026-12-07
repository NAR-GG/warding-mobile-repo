import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:webview_flutter/webview_flutter.dart';

class _ScriptController implements WebViewController {
  final scripts = <String>[];

  @override
  Future<void> runJavaScript(String javaScript) async {
    scripts.add(javaScript);
  }

  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

void main() {
  setUp(WebViewWarmup.debugReset);

  test('setActive 는 웹에 활성 여부를 전역 값과 호출로 전한다', () async {
    final controller = _ScriptController();
    final warmup = WebViewWarmup.of(AppNavTab.home)
      ..debugSetController(controller);

    await warmup.setActive(false);
    await warmup.setActive(true);

    expect(controller.scripts, hasLength(2));
    expect(controller.scripts[0], contains('__wardingTabActive=false'));
    expect(controller.scripts[0], contains('__wardingSetTabActive(false)'));
    expect(controller.scripts[1], contains('__wardingTabActive=true'));
  });

  test('컨트롤러가 없어도 던지지 않는다', () async {
    await WebViewWarmup.of(AppNavTab.home).setActive(false);
  });
}
