import 'package:flutter/foundation.dart' show ValueListenable;
import 'package:flutter/material.dart';

import 'package:warding/core/ui/app_bottom_nav.dart';

/// [AppBottomNav] 를 화면 아래에 얹는 공통 장치.
///
/// - [visible] 이 false 면 아래로 내리며 숨긴다(웹 시트가 열리면 네이티브 모달이 네비 위를 덮는 것과
///   같게 보이도록). 숨겨진 동안은 터치도 통과시킨다.
/// - [shrink] 의 축소 여부를 [AppBottomNav.compact] 로 넘긴다.
///
/// 웹뷰 탭 화면이 자기 바를 그릴 때와 탭 셸이 하나뿐인 바를 그릴 때가 같은 코드를 쓴다.
class AppBottomNavDock extends StatelessWidget {
  const AppBottomNavDock({
    super.key,
    required this.currentTab,
    required this.shrink,
    required this.visible,
    required this.onTabSelected,
  });

  final AppNavTab currentTab;
  final BottomNavShrinkController shrink;
  final ValueListenable<bool> visible;
  final ValueChanged<AppNavTab> onTabSelected;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([shrink, visible]),
      builder: (context, _) => IgnorePointer(
        ignoring: !visible.value,
        child: AnimatedSlide(
          offset: visible.value ? Offset.zero : const Offset(0, 1.6),
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
          child: AnimatedOpacity(
            opacity: visible.value ? 1 : 0,
            duration: const Duration(milliseconds: 200),
            child: AppBottomNav(
              currentTab: currentTab,
              onTabSelected: onTabSelected,
              compact: shrink.compact,
            ),
          ),
        ),
      ),
    );
  }
}
