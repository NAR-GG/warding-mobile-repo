import 'package:flutter_test/flutter_test.dart';
import 'package:warding/app/bridge/bridge_protocol.dart';
import 'package:warding/app/bridge/webview_auth.dart';

void main() {
  const base = BridgeEnv(
    signedIn: true,
    reduceMotion: false,
    safeAreaTop: 47,
    safeAreaBottom: 34,
  );

  test('toJson: 기본값은 하단 네비 없음·능력 목록 전체이고 appVersion 은 빠진다', () {
    final json = base.toJson();
    expect(json['hasBottomNav'], false);
    expect(json['supports'], kBridgeCapabilities);
    expect(json.containsKey('appVersion'), isFalse);
    expect(json['signedIn'], true);
    expect(json['reduceMotion'], false);
    expect(json['safeAreaTop'], 47);
    expect(json['safeAreaBottom'], 34);
  });

  test('toJson: appVersion 이 있으면 싣는다', () {
    const env = BridgeEnv(
      signedIn: false,
      reduceMotion: true,
      safeAreaTop: 0,
      safeAreaBottom: 0,
      hasBottomNav: true,
      appVersion: '1.0.42+92',
    );
    final json = env.toJson();
    expect(json['appVersion'], '1.0.42+92');
    expect(json['hasBottomNav'], true);
    expect(json['reduceMotion'], true);
  });

  test('current: context 가 없으면 세이프 에어리어 0·동작 줄이기 꺼짐·네비 없음', () {
    final env = BridgeEnv.current(signedIn: true);
    expect(env.signedIn, isTrue);
    expect(env.reduceMotion, isFalse);
    expect(env.safeAreaTop, 0);
    expect(env.safeAreaBottom, 0);
    expect(env.hasBottomNav, isFalse);
    expect(env.supports, kBridgeCapabilities);
  });

  test('current: hasBottomNav 를 전달한다', () {
    expect(BridgeEnv.current(signedIn: false, hasBottomNav: true).hasBottomNav, isTrue);
  });

  test('Dart enum 이름이 웹 규약과 같다(웹 protocol.ts 의 type·method)', () {
    expect(BridgeNotify.values.map((e) => e.name), [
      'height', 'ready', 'navigate', 'back', 'scroll', 'navVisible',
    ]);
    expect(BridgeCall.values.map((e) => e.name), [
      'openPhotoViewer', 'share', 'signOut', 'withdraw', 'getPref', 'setPref',
      'getNotificationPermission', 'requestNotificationPermission', 'refreshAuth',
    ]);
    expect(BridgeNotify.parse('scroll'), BridgeNotify.scroll);
    expect(BridgeNotify.parse('nope'), isNull);
    expect(BridgeNotify.parse(null), isNull);
    expect(BridgeCall.parse('refreshAuth'), BridgeCall.refreshAuth);
    expect(BridgeCall.parse(null), isNull);
  });

  test('쿠키 이름이 웹 규약(shared/i18n·shared/lib)과 같다', () {
    expect(kAuthCookieName, 'warding_jwt');
    expect(kLangCookieName, 'warding_lang');
    expect(kUtcOffsetCookieName, 'warding_utc_offset');
  });

  test('WebViewAuth.currentUtcOffsetMinutes 는 주입한 오프셋을 따른다(시간대 변경 감지)', () {
    final original = WebViewAuth.deviceOffsetMinutes;
    addTearDown(() => WebViewAuth.deviceOffsetMinutes = original);

    WebViewAuth.deviceOffsetMinutes = () => -480;
    expect(WebViewAuth.currentUtcOffsetMinutes, -480);
    WebViewAuth.deviceOffsetMinutes = () => 345;
    expect(WebViewAuth.currentUtcOffsetMinutes, 345);
  });

  test('`share` 는 미선언이고 나머지 Stage C·A 는 선언돼 있다', () {
    expect(kBridgeCapabilities, isNot(contains('share')));
    for (final n in BridgeNotify.values) {
      expect(kBridgeCapabilities, contains(n.name));
    }
    for (final c in BridgeCall.values.where((c) => c != BridgeCall.share)) {
      expect(kBridgeCapabilities, contains(c.name));
    }
  });
}
