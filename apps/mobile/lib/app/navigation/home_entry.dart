import 'package:flutter/material.dart';

import 'package:warding/app/navigation/main_tab_shell.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/features/home/presentation/screens/home_screen.dart';

/// 홈을 웹뷰로 열지. **홈으로 들어가는 모든 곳**(탭·스플래시·로그인·온보딩·마이구독의 뒤로)이
/// [buildHomeScreen] 하나를 거친다 — 웹 배포가 막히면 이 값만 false 로 되돌린다.
/// 네이티브 [HomeScreen] 은 지우지 않았다.
const bool kHomeUseWeb = true;

/// 홈 화면 위젯.
///
/// 웹 홈이면 **탭 셸**([MainTabShell], 초기 탭 홈)이다 — 하단 네비는 셸이 하나만 그리고 본문만
/// 웹뷰가 갈아 끼워진다. 홈 본문은 들어올 때마다 다시 받는다(`reloadOnEnter`).
Widget buildHomeScreen() => kHomeUseWeb
    ? const MainTabShell(initialTab: AppNavTab.home)
    : const HomeScreen();
