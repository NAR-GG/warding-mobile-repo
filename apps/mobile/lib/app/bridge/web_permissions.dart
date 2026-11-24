/// 웹이 묻는 OS 권한(Stage C) — 알림 권한 조회·요청.
///
/// 마이 구독 화면의 "알림 권한 안내 배너"가 쓴다. 네이티브 `SubscriptionFeedViewModel` 의
/// `refreshNotificationPermission`·`requestNotificationPermission` 과 같은 규칙이다: 허용이면
/// 배너가 없고, 배너를 누르면 권한을 요청하며, **영구 거부 상태면 앱 설정으로 보낸다.**
///
/// 웹이 하이드레이션 때 곧바로 부르므로 **미리 데워 둔 탭의 기본 핸들러에도 연결한다**
/// (`webview_warmup.dart`) — 화면이 붙기 전에 온 요청이 사라지지 않게.
library;

import 'package:permission_handler/permission_handler.dart';

/// 알림 권한이 허용돼 있는가.
Future<bool> isNotificationPermissionGranted() async =>
    (await Permission.notification.status).isGranted;

/// 알림 권한을 요청한다. 허용되면 true. 영구 거부면 앱 설정을 열고 false 를 돌려준다.
Future<bool> requestNotificationPermission() async {
  final status = await Permission.notification.request();
  if (status.isGranted) return true;
  if (status.isPermanentlyDenied) await openAppSettings();
  return false;
}
