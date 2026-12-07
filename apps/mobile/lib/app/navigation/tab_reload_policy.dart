import 'package:warding/core/ui/app_bottom_nav.dart';

const Duration kReloadStaleAfter = Duration(seconds: 30);

bool reloadOnEnter(AppNavTab tab) => switch (tab) {
  AppNavTab.schedule || AppNavTab.matchList || AppNavTab.subscription => true,
  AppNavTab.home ||
  AppNavTab.myPlayer ||
  AppNavTab.community ||
  AppNavTab.mypage => false,
};

Duration? reloadStaleAfter(AppNavTab tab) => switch (tab) {
  AppNavTab.schedule || AppNavTab.matchList => kReloadStaleAfter,
  _ => null,
};
