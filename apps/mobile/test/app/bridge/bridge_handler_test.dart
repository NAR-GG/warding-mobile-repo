// 브리지 핸들러 회귀 테스트.
//
// 웹 쪽 `protocol.ts` 와 메시지 형식이 어긋나면 런타임에야 드러난다. 여기서
// **웹이 보내는 실제 JSON 문자열**을 넣어 네이티브 동작이 불리는지 고정한다.

import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'package:warding/app/bridge/bridge_handler.dart';
import 'package:warding/app/bridge/bridge_protocol.dart';

/// `runJavaScript` 로 나간 스크립트를 모아 두는 가짜 컨트롤러.
class _FakeController implements WebViewController {
  final scripts = <String>[];

  @override
  Future<void> runJavaScript(String javaScript) async {
    scripts.add(javaScript);
  }

  @override
  noSuchMethod(Invocation invocation) => Future<void>.value();
}

void main() {
  late _FakeController controller;
  late List<String> log;
  late BridgeHandler bridge;

  setUp(() {
    controller = _FakeController();
    log = [];
    bridge = BridgeHandler(
      controller: controller,
      onHeight: (h) => log.add('height:$h'),
      onReady: (at) => log.add('ready'),
      onBack: () => log.add('back'),
      onNavigate: (r) => log.add('navigate:$r'),
      openPhotoViewer: (urls, index) async =>
          log.add('photo:${urls.length}@$index'),
      signOut: () async => log.add('signOut'),
      withdraw: () async => log.add('withdraw'),
    );
  });

  /// 채널을 거치지 않고 핸들러에 직접 넣는다 — `attach()` 는 플랫폼 채널이라
  /// 단위 테스트에서 못 쓴다.
  Future<void> send(Map<String, Object?> json) async {
    // ignore: invalid_use_of_visible_for_testing_member
    await bridge.handleForTest(jsonEncode(json));
  }

  group('Stage A', () {
    test('height 를 전달한다', () async {
      await send({'stage': 'a', 'type': 'height', 'height': 420});
      expect(log, ['height:420.0']);
    });

    test('높이가 0 이하면 무시한다', () async {
      await send({'stage': 'a', 'type': 'height', 'height': 0});
      expect(log, isEmpty);
    });

    test('ready·back·navigate', () async {
      await send({'stage': 'a', 'type': 'ready', 'at': 1});
      await send({'stage': 'a', 'type': 'back'});
      await send({'stage': 'a', 'type': 'navigate', 'route': '/x'});
      expect(log, ['ready', 'back', 'navigate:/x']);
    });

    test('빈 route 는 무시한다', () async {
      await send({'stage': 'a', 'type': 'navigate', 'route': ''});
      expect(log, isEmpty);
    });

    test('모르는 type 이어도 죽지 않는다', () async {
      await send({'stage': 'a', 'type': 'nope'});
      expect(log, isEmpty);
    });

    test('모르는 type 은 웹에 되돌린다', () async {
      // **조용히 삼키면 안 된다.** 웹은 즉시 배포되고 앱은 업데이트를
      // 기다리므로 구버전이 새 메시지를 받는 일이 반드시 생긴다 — 아무것도
      // 안 돌려주면 웹은 "보냈으니 됐다" 고 믿는다.
      await send({'stage': 'a', 'type': 'brandNew'});

      final script = controller.scripts.single;
      expect(script, contains('unsupported'));
      expect(script, contains('brandNew'));
    });
  });

  group('Stage A — 스크롤·네비 표시', () {
    test('scroll 의 y 를 전달한다(음수는 0)', () async {
      final ys = <double>[];
      final b = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
        onScroll: ys.add,
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'scroll', 'y': 120.5}),
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'scroll', 'y': -30}),
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'scroll', 'y': 'x'}),
      );
      expect(ys, [120.5, 0]);
    });

    test('navVisible 는 bool 만 받는다', () async {
      final seen = <bool>[];
      final b = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
        onNavVisible: seen.add,
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'navVisible', 'visible': false}),
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'navVisible', 'visible': true}),
      );
      await b.handleForTest(
        jsonEncode({'stage': 'a', 'type': 'navVisible', 'visible': 'no'}),
      );
      expect(seen, [false, true]);
    });

    test(
      '네비 없는 화면(핸들러 없음)은 scroll·navVisible 을 조용히 무시한다(unsupported 아님)',
      () async {
        await bridge.handleForTest(
          jsonEncode({'stage': 'a', 'type': 'scroll', 'y': 10}),
        );
        await bridge.handleForTest(
          jsonEncode({'stage': 'a', 'type': 'navVisible', 'visible': false}),
        );
        expect(controller.scripts, isEmpty);
      },
    );
  });

  group('Stage A — 햅틱', () {
    test('style 을 HapticFeedback 으로 옮긴다(모르는 값은 selection)', () async {
      TestWidgetsFlutterBinding.ensureInitialized();
      final calls = <Object?>[];
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(SystemChannels.platform, (call) async {
            if (call.method == 'HapticFeedback.vibrate') {
              calls.add(call.arguments);
            }
            return null;
          });
      addTearDown(
        () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(SystemChannels.platform, null),
      );

      for (final style in ['light', 'medium', 'selection', 'weird']) {
        await send({'stage': 'a', 'type': 'haptic', 'style': style});
      }
      expect(calls, [
        'HapticFeedbackType.lightImpact',
        'HapticFeedbackType.mediumImpact',
        'HapticFeedbackType.selectionClick',
        'HapticFeedbackType.selectionClick',
      ]);
      expect(controller.scripts, isEmpty, reason: '모르는 메시지로 되돌리면 안 된다');
    });
  });

  group('Stage C — 알림 권한', () {
    BridgeHandler make({bool granted = true}) => BridgeHandler(
      controller: controller,
      onHeight: (_) {},
      onReady: (_) {},
      onBack: () {},
      onNavigate: (_) {},
      openPhotoViewer: (_, _) async {},
      getNotificationPermission: () async => granted,
      requestNotificationPermission: () async => !granted,
    );

    test('조회는 granted/denied 를 돌려준다', () async {
      await make().handleForTest(
        jsonEncode({
          'stage': 'c',
          'id': 'p1',
          'method': 'getNotificationPermission',
        }),
      );
      await make(granted: false).handleForTest(
        jsonEncode({
          'stage': 'c',
          'id': 'p2',
          'method': 'getNotificationPermission',
        }),
      );
      expect(controller.scripts[0], contains('granted'));
      expect(controller.scripts[1], contains('denied'));
    });

    test('요청은 결과 상태를 돌려준다', () async {
      await make(granted: false).handleForTest(
        jsonEncode({
          'stage': 'c',
          'id': 'p3',
          'method': 'requestNotificationPermission',
        }),
      );
      expect(controller.scripts.single, contains('granted'));
    });

    test('핸들러가 없으면 실패를 돌려준다', () async {
      await bridge.handleForTest(
        jsonEncode({
          'stage': 'c',
          'id': 'p4',
          'method': 'getNotificationPermission',
        }),
      );
      expect(controller.scripts.single, contains('\\"ok\\":false'));
    });
  });

  group('Stage C — 인증 복구(refreshAuth)', () {
    BridgeHandler make(Future<String> Function(bool) fn) => BridgeHandler(
      controller: controller,
      onHeight: (_) {},
      onReady: (_) {},
      onBack: () {},
      onNavigate: (_) {},
      openPhotoViewer: (_, _) async {},
      refreshAuth: fn,
    );

    test('serverRejected 를 전달하고 결과를 돌려준다', () async {
      bool? seen;
      await make((rejected) async {
        seen = rejected;
        return 'ok';
      }).handleForTest(
        jsonEncode({
          'stage': 'c',
          'id': 'r1',
          'method': 'refreshAuth',
          'serverRejected': true,
        }),
      );
      expect(seen, isTrue);
      expect(controller.scripts.single, contains(r'\"value\":\"ok\"'));
    });

    test('필드가 없으면 쿠키 유실(false)로 본다', () async {
      bool? seen;
      await make((rejected) async {
        seen = rejected;
        return 'signedOut';
      }).handleForTest(
        jsonEncode({'stage': 'c', 'id': 'r2', 'method': 'refreshAuth'}),
      );
      expect(seen, isFalse);
      expect(controller.scripts.single, contains('signedOut'));
    });

    test('핸들러가 없으면 실패를 돌려준다', () async {
      await send({'stage': 'c', 'id': 'r3', 'method': 'refreshAuth'});
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });
  });

  group('Stage C', () {
    test('사진 뷰어를 열고 성공을 돌려준다', () async {
      await send({
        'stage': 'c',
        'id': 'c1',
        'method': 'openPhotoViewer',
        'urls': ['a', 'b'],
        'index': 1,
      });
      expect(log, ['photo:2@1']);
      // 페이로드가 JS 문자열 리터럴로 한 번 더 인코딩돼 따옴표가 이스케이프된다.
      expect(controller.scripts.single, contains(r'\"id\":\"c1\"'));
      expect(controller.scripts.single, contains(r'\"ok\":true'));
    });

    test('urls 가 비면 실패를 돌려준다', () async {
      await send({
        'stage': 'c',
        'id': 'c2',
        'method': 'openPhotoViewer',
        'urls': <String>[],
      });
      expect(log, isEmpty);
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('signOut·withdraw 를 부르고 성공을 돌려준다', () async {
      await send({'stage': 'c', 'id': 'c4', 'method': 'signOut'});
      await send({'stage': 'c', 'id': 'c5', 'method': 'withdraw'});
      expect(log, ['signOut', 'withdraw']);
      expect(controller.scripts, hasLength(2));
      expect(
        controller.scripts.every((s) => s.contains(r'\"ok\":true')),
        isTrue,
      );
    });

    test('withdraw 가 던지면 실패를 돌려준다 (웹이 안내를 띄운다)', () async {
      bridge = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
        withdraw: () async => throw StateError('탈퇴 실패'),
      );
      await send({'stage': 'c', 'id': 'c6', 'method': 'withdraw'});
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('핸들러를 안 넘긴 화면은 signOut 에 실패를 돌려준다', () async {
      bridge = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
      );
      await send({'stage': 'c', 'id': 'c7', 'method': 'signOut'});
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('getPref 는 값을 돌려주고 setPref 는 저장한다', () async {
      final store = <String, String>{'k': 'v'};
      bridge = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
        getPref: (key) async => store[key] ?? (throw ArgumentError(key)),
        setPref: (key, value) async => store[key] = value,
      );
      await send({'stage': 'c', 'id': 'p1', 'method': 'getPref', 'key': 'k'});
      expect(controller.scripts.last, contains(r'\"value\":\"v\"'));

      await send({
        'stage': 'c',
        'id': 'p2',
        'method': 'setPref',
        'key': 'k',
        'value': 'w',
      });
      expect(store['k'], 'w');
      expect(controller.scripts.last, contains(r'\"ok\":true'));

      // 모르는 키는 실패로 돌아온다.
      await send({'stage': 'c', 'id': 'p3', 'method': 'getPref', 'key': 'zz'});
      expect(controller.scripts.last, contains(r'\"ok\":false'));
    });

    test('setPref 는 문자열이 아닌 값을 거절한다', () async {
      var called = false;
      bridge = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async {},
        setPref: (_, _) async => called = true,
      );
      await send({
        'stage': 'c',
        'id': 'p4',
        'method': 'setPref',
        'key': 'k',
        'value': true,
      });
      expect(called, isFalse);
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('모르는 method 는 실패를 돌려준다', () async {
      await send({'stage': 'c', 'id': 'c3', 'method': 'nope'});
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('제거된 share 는 모르는 method 로 실패를 돌려주고 아무것도 부르지 않는다', () async {
      await send({
        'stage': 'c',
        'id': 'c-share',
        'method': 'share',
        'url': 'https://example.com',
      });
      expect(controller.scripts.single, contains(r'\"ok\":false'));
      expect(controller.scripts.single, contains('c-share'));
      expect(log, isEmpty);
      expect(kBridgeCapabilities, isNot(contains('share')));
    });

    test('핸들러가 던지면 에러를 전달한다', () async {
      bridge = BridgeHandler(
        controller: controller,
        onHeight: (_) {},
        onReady: (_) {},
        onBack: () {},
        onNavigate: (_) {},
        openPhotoViewer: (_, _) async => throw StateError('실패'),
      );
      await send({
        'stage': 'c',
        'id': 'c4',
        'method': 'openPhotoViewer',
        'urls': ['a'],
      });
      expect(controller.scripts.single, contains(r'\"ok\":false'));
    });

    test('id 가 없으면 아무것도 하지 않는다', () async {
      await send({
        'stage': 'c',
        'method': 'openPhotoViewer',
        'urls': ['a'],
      });
      expect(log, isEmpty);
      expect(controller.scripts, isEmpty);
    });
  });

  group('Stage B', () {
    test('env 를 뿌린다', () async {
      await bridge.broadcastEnv(
        const BridgeEnv(
          signedIn: true,
          reduceMotion: false,
          safeAreaTop: 59,
          safeAreaBottom: 34,
        ),
      );
      final script = controller.scripts.single;
      expect(script, contains('__wardingReceive'));
      expect(script, contains(r'\"signedIn\":true'));
    });

    test('env 에 능력 목록이 실린다', () async {
      // 웹이 `isSupported()` 로 읽는 값이다. 안 실리면 웹이 전부 미지원으로
      // 보고 브리지를 아예 안 쓴다.
      await bridge.broadcastEnv(
        const BridgeEnv(
          signedIn: false,
          reduceMotion: false,
          safeAreaTop: 0,
          safeAreaBottom: 0,
        ),
      );
      final script = controller.scripts.single;
      expect(script, contains('supports'));
      expect(script, contains('openPhotoViewer'));
    });
  });

  test('깨진 JSON 은 조용히 무시한다', () async {
    // ignore: invalid_use_of_visible_for_testing_member
    await bridge.handleForTest('{ not json');
    expect(log, isEmpty);
  });
}
