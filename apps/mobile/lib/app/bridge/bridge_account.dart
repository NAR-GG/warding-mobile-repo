import 'package:flutter/material.dart';

import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/features/login/presentation/screens/login_screen.dart';

Future<void> bridgeSignOut(BuildContext context) async {
  final navigator = Navigator.of(context);
  await AuthService.instance.signOut();
  _goToLogin(navigator);
}

Future<void> bridgeWithdraw(BuildContext context) async {
  final navigator = Navigator.of(context);
  // **await 전에** 찍는다 — `withdraw()` 가 `Analytics.reset()` 을
  // 부르므로 뒤에 찍으면 누가 탈퇴했는지 알 수 없다(네이티브
  // `WithdrawScreen` 과 같은 이유).
  Analytics.track(AnalyticsEvent.withdrawButtonClick, {
    AnalyticsProp.locationPage: AnalyticsPage.withdraw,
  });
  await AuthService.instance.withdraw();
  _goToLogin(navigator);
}

void _goToLogin(NavigatorState navigator) {
  if (!navigator.mounted) return;
  navigator.pushAndRemoveUntil(
    MaterialPageRoute<void>(
      settings: const RouteSettings(name: AnalyticsPage.login),
      builder: (_) => const LoginScreen(),
    ),
    (route) => false,
  );
}
