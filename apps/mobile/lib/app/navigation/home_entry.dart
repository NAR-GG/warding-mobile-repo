import 'package:flutter/material.dart';

import 'package:warding/app/navigation/main_tab_shell.dart';
import 'package:warding/core/ui/app_bottom_nav.dart';

/// 홈 화면 위젯.
///
/// **탭 셸**([MainTabShell], 초기 탭 홈)이다 — 하단 네비는 셸이 하나만 그리고 본문만
/// 웹뷰가 갈아 끼워진다.
Widget buildHomeScreen() => const MainTabShell(initialTab: AppNavTab.home);
