import 'package:flutter/material.dart';

import 'package:warding/app/bridge/webview_tab_screen.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/features/home/presentation/screens/home_screen.dart';

/// 홈을 웹뷰로 열지. **홈으로 들어가는 모든 곳**(탭·스플래시·로그인·온보딩·마이구독의 뒤로)이
/// [buildHomeScreen] 하나를 거친다 — 웹 배포가 막히면 이 값만 false 로 되돌린다.
/// 네이티브 [HomeScreen] 은 지우지 않았다.
const bool kHomeUseWeb = true;

/// 홈 화면 위젯.
///
/// 웹 홈([homeRoute])은 하단 탭만 네이티브가 그린다(`WebViewTabScreen`). 들어올 때마다 다시
/// 받는다(`reloadOnEnter`) — 네이티브 홈이 진입마다 새로 만들어져 최신을 읽던 것과 같다.
Widget buildHomeScreen() => kHomeUseWeb
    ? const WebViewTabScreen(
        route: homeRoute,
        tab: AppNavTab.home,
        reloadOnEnter: true,
      )
    : const HomeScreen();
