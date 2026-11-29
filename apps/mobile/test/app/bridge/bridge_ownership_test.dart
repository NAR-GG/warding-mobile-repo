import 'package:flutter_test/flutter_test.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/webview_warmup.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';

class _FakeController implements WebViewController {
  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

BridgeHandler _screenBridge(WebViewController c) => BridgeHandler(
  controller: c,
  onHeight: (_) {},
  onReady: (_) {},
  onBack: () {},
  onNavigate: (_) async {},
  openPhotoViewer: (_, _) async {},
  share: (_, _) async {},
);

/// 탭 웹뷰의 브리지 핸들러 소유권. 같은 탭에 다시 들어올 때(셸이 본문을 새로 마운트) 새 화면이
/// 먼저 attach 하고 옛 화면이 나중에 dispose 되는 순서를 밟는다.
void main() {
  late _FakeController controller;
  late WebViewWarmup warmup;

  setUp(() {
    WebViewWarmup.debugReset();
    controller = _FakeController();
    warmup = WebViewWarmup.of(AppNavTab.community)
      ..debugSetController(controller);
  });

  test('붙어 있는 화면이 없으면 기본 핸들러를 되살린다', () {
    final old = _screenBridge(controller)..attach();
    old.detach(); // 옛 화면 dispose: 자기 핸들러를 내려놓고
    expect(BridgeHandler.activeFor(controller), isNull);

    warmup.restoreDefaultBridge(); // 기본 핸들러를 복구한다
    expect(BridgeHandler.activeFor(controller), isNotNull);
    expect(BridgeHandler.activeFor(controller), isNot(same(old)));
  });

  test('같은 탭 재진입: 새 화면이 먼저 붙었으면 옛 화면의 정리가 덮어쓰지 않는다', () {
    final old = _screenBridge(controller)..attach();
    final fresh = _screenBridge(controller)..attach(); // 새 화면 initState

    // 옛 화면 dispose 순서 그대로: detach → restoreDefaultBridge.
    old.detach();
    warmup.restoreDefaultBridge();

    expect(
      BridgeHandler.activeFor(controller),
      same(fresh),
      reason: '새 화면의 navigate·사진 뷰어 핸들러가 기본 핸들러로 바뀌면 안 된다',
    );
  });

  test('옛 화면의 detach 는 이어받은 새 핸들러를 건드리지 않는다', () {
    final old = _screenBridge(controller)..attach();
    final fresh = _screenBridge(controller)..attach();
    old.detach();
    expect(BridgeHandler.activeFor(controller), same(fresh));

    fresh.detach();
    expect(BridgeHandler.activeFor(controller), isNull);
  });
}
