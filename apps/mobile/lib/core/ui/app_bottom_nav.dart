import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';
import 'package:warding_i18n/app_localizations.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:warding_assets/warding_assets.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding_tokens/app_dimens.dart';

/// 하단 네비 탭. 이름은 믹스패널 `tab_name`·`location_page` 값으로 그대로
/// 쓰이므로(`AppNavTab.matchList` → `match_list`) 설계 문서의 값과 어긋나지
/// 않게 유지한다.
enum AppNavTab {
  home,
  schedule,
  matchList,

  /// 내 선수 — 구독한 선수의 선수 페이지(웹). 값이 `my_player` 로 나간다(홈 '구독 N명 전체' 가 여는
  /// 구독 선수 목록 화면은 `AnalyticsPage.myPlayers` 로 따로 있다).
  myPlayer,
  community,
  subscription,
  mypage;

  /// 믹스패널 전송용 값. enum 이름을 snake_case 로 바꾼다.
  String get analyticsValue => name.replaceAllMapped(
    RegExp(r'[A-Z]'),
    (m) => '_${m.group(0)!.toLowerCase()}',
  );
}

class AppBottomNav extends StatefulWidget {
  const AppBottomNav({
    super.key,
    this.currentTab = AppNavTab.schedule,
    required this.onTabSelected,
    this.compact = false,
  });

  /// 현재 활성 탭. 기본값은 경기일정([AppNavTab.schedule]).
  final AppNavTab currentTab;

  /// 탭 선택 콜백.
  final ValueChanged<AppNavTab> onTabSelected;

  /// 축소 표시 여부. 목록을 내리는 동안 살짝 작아져 콘텐츠를 덜 가린다.
  /// 스크롤 방향에 맞춰 켜고 끄려면 [BottomNavShrinkController] 를 쓴다.
  final bool compact;

  /// 축소 시 배율. 라벨까지 같이 줄어들어 읽기 힘들어지지 않도록 완만하게 잡았다.
  static const double _compactFactor = 0.82;

  /// 활성 pill 이 이전 탭에서 새 탭으로 옮겨 가는 시간·곡선.
  static const Duration moveDuration = Duration(milliseconds: 280);
  static const Curve moveCurve = Curves.easeOutCubic;

  /// 탭 순서·아이콘 정의 (디자인 시안 순서: 홈·경기·내 선수·커뮤니티·마이페이지). 라벨은 build에서
  /// l10n으로 가져온다.
  ///
  /// 마이구독은 홈 알림 벨로 진입 경로를 옮기며 하단 네비에서 뺐다(2026-09-29
  /// 결정). [AppNavTab.subscription] 자체와 화면·라우팅은 그대로 둬 다른 진입
  /// 경로(구독하기 버튼 등)에는 영향이 없다.
  ///
  /// 경기리스트도 같은 방식으로 뺐다 — 월간 캘린더와 리스트를 경기일정 화면
  /// 안에서 토글로 바꿔 보게 되면서(`ScheduleScreen`) 탭을 왕복할 이유가
  /// 없어졌다. [AppNavTab.matchList] 와 라우팅은 그대로 둬 홈 '전체 대진'
  /// 같은 진입 경로에는 영향이 없다.
  static const List<({String icon, AppNavTab tab})> _items = [
    (icon: WardingIcons.home, tab: AppNavTab.home),
    (icon: WardingIcons.calendarEvent, tab: AppNavTab.schedule),
    // (icon: 'assets/icons/layout-list.svg', tab: AppNavTab.matchList),
    (icon: WardingIcons.emptyHeart, tab: AppNavTab.myPlayer),
    (icon: WardingIcons.messageCircleHeart, tab: AppNavTab.community),
    // (icon: 'assets/icons/empty-stars.svg', tab: AppNavTab.subscription),
    (icon: WardingIcons.user, tab: AppNavTab.mypage),
  ];

  /// 하단 네비에 실제로 그려지는 탭 수. [AppNavTab.values.length]와 다를 수
  /// 있다(마이구독처럼 enum은 남아 있지만 목록에서 뺀 탭이 있을 때).
  static int get visibleTabCount => _items.length;

  /// 바 폭(335)에 맞추기 위해 좁힌 비활성 chip 치수. 탭이 5개였을 때 정한
  /// 값으로, 경기리스트를 빼 4개가 된 뒤에도 그대로 둔다 — 간격을
  /// 남는 폭으로 자동 분배하므로 탭 수가 줄면 chip 은 그대로고 간격만 넓어진다.
  ///
  /// 활성 chip 폭은 최소폭 없이 아이콘+라벨+패딩(좌우 16)만큼만 차지한다. 활성 라벨이
  /// 길어져도 잘리지 않고 남는 폭만 간격이 줄어든다.
  static const double _inactiveSize = 40;

  /// 아이콘별 시각 크기 보정(24 박스 대비 비율). 다른 아이콘은 24 격자에 16~19 로 그려지는데
  /// `empty-heart.svg`(22x20)는 캔버스를 가득 채워 24 박스에서 더 크게 보이므로 줄인다.
  /// 같은 에셋을 프로필 수정·알림 피드도 쓰므로 파일을 고치지 않고 여기서만 보정한다.
  static double _iconFit(String icon) =>
      icon == WardingIcons.emptyHeart ? 0.75 : 1.0;

  @override
  State<AppBottomNav> createState() => _AppBottomNavState();
}

class _AppBottomNavState extends State<AppBottomNav>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: AppBottomNav.moveDuration,
    value: 1,
  );

  /// 전환 시작 시점의 탭별 활성도(0~1)와 끝 값. 진행 중에 다시 눌려도 **지금 보이는 값**에서
  /// 이어 가도록 매번 스냅샷을 새로 잡는다.
  late List<double> _from = _targetActivity(widget.currentTab);
  late List<double> _to = _from;

  /// 전환 시작 시점의 pill 사각형(바 안쪽 좌표)과 불투명도. 처음에는 아직 모른다(첫 build 에서 채움).
  Rect? _pillFrom;
  double _pillOpacityFrom = 1;

  /// 마지막으로 그린 pill. 전환을 시작할 때 "지금 pill 이 어디 있는가" 의 근거다.
  Rect? _lastPill;
  double _lastPillOpacity = 1;

  static List<double> _targetActivity(AppNavTab tab) => [
    for (final item in AppBottomNav._items) item.tab == tab ? 1.0 : 0.0,
  ];

  @override
  void didUpdateWidget(AppBottomNav old) {
    super.didUpdateWidget(old);
    if (old.currentTab == widget.currentTab) return;

    // 지금 보이는 상태를 시작점으로 삼는다.
    final e = AppBottomNav.moveCurve.transform(_controller.value);
    _from = [for (var i = 0; i < _to.length; i++) _lerp(_from[i], _to[i], e)];
    _pillFrom = _lastPill;
    _pillOpacityFrom = _lastPillOpacity;
    _to = _targetActivity(widget.currentTab);
    _controller.forward(from: 0);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  static double _lerp(double a, double b, double t) => a + (b - a) * t;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final width = MediaQuery.of(context).size.width;
    final scale = width.clamp(320.0, 430.0) / 375;

    final labels = {
      AppNavTab.home: l.navHome,
      AppNavTab.schedule: l.navSchedule,
      AppNavTab.matchList: l.navMatchList,
      AppNavTab.myPlayer: l.navMyPlayer,
      AppNavTab.community: l.navCommunity,
      AppNavTab.subscription: l.navSubscription,
      AppNavTab.mypage: l.navMyPage,
    };

    final geometry = _NavGeometry(
      scale: scale,
      labels: [for (final item in AppBottomNav._items) labels[item.tab]!],
      textStyle: _labelStyle(scale),
      textScaler: MediaQuery.textScalerOf(context),
      textDirection: Directionality.of(context),
    );

    // 탭 전환은 라우트 교체가 아니라 상태 변경이다(→ `MainTabShell`). 바가 하나로
    // 유지되므로 [didUpdateWidget] 에서 이전 상태를 이어받아 pill 을 옮길 수 있다.
    final bar = SizedBox(
      width: 335 * scale,
      height: AppDimens.componentBottomNavHeight * scale,
      child: Padding(
        padding: EdgeInsets.all(12 * scale),
        child: SizedBox(
          width: geometry.innerWidth,
          height: geometry.innerHeight,
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, _) => _buildItems(geometry),
          ),
        ),
      ),
    );

    // 축소는 AnimatedScale 로 통째로 줄인다. 내부 치수를 따로 애니메이션하면 블러
    // 영역·테두리가 프레임마다 다시 잡히므로, 그려진 결과만 축소하는 쪽이 매끄럽다.
    //
    // alignment 를 bottomCenter 로 둬서 줄어들 때 아래쪽 여백(각 화면의
    // Positioned bottom)이 유지된 채 위쪽으로만 작아진다.
    return Center(
      child: AnimatedScale(
        scale: widget.compact ? AppBottomNav._compactFactor : 1,
        alignment: Alignment.bottomCenter,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        child: _GlassBar(scale: scale, child: bar),
      ),
    );
  }

  static TextStyle _labelStyle(double scale) => TextStyle(
    fontFamily: WardingFonts.pretendard,
    fontWeight: FontWeight.w600,
    fontSize: 14 * scale,
    height: 24 / 14,
    letterSpacing: 0,
    color: AppColors.narGray400,
  );

  Widget _buildItems(_NavGeometry g) {
    final e = AppBottomNav.moveCurve.transform(_controller.value);
    final act = [
      for (var i = 0; i < _to.length; i++) _lerp(_from[i], _to[i], e),
    ];
    final rects = g.itemRects(act);

    // 새로 활성이 되는 탭(없으면 null — 마이구독처럼 바에 없는 탭).
    final target = _to.indexOf(1.0);
    final toRect = target < 0 ? null : g.itemRects(_to)[target];
    final liveTo = target < 0 ? null : rects[target];

    Rect? pill;
    double pillOpacity;
    if (liveTo != null) {
      // 시작이 보이지 않았다면(처음·바 밖 탭에서 옴) 제자리에서 나타난다.
      final from = _pillFrom ?? toRect!;
      pillOpacity = _lerp(_pillOpacityFrom, 1, e);
      pill = _pillOpacityFrom <= 0 ? liveTo : Rect.lerp(from, liveTo, e);
    } else {
      // 바 밖 탭으로 갔다 — 있던 자리에서 사라진다.
      pill = _pillFrom;
      pillOpacity = _lerp(_pillOpacityFrom, 0, e);
    }
    _lastPill = pill;
    _lastPillOpacity = pill == null ? 0 : pillOpacity;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        if (pill != null && pillOpacity > 0)
          Positioned.fromRect(
            key: const ValueKey('nav-pill'),
            rect: pill,
            child: Opacity(
              opacity: pillOpacity.clamp(0.0, 1.0),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: AppColors.narNavSelectedBg,
                  borderRadius: BorderRadius.circular(26 * g.scale),
                ),
              ),
            ),
          ),
        for (var i = 0; i < AppBottomNav._items.length; i++)
          Positioned.fromRect(
            rect: rects[i],
            child: _NavItem(
              icon: AppBottomNav._items[i].icon,
              label: g.labels[i],
              scale: g.scale,
              activity: act[i],
              labelWidth: g.labelWidths[i],
              onTap: () => widget.onTabSelected(AppBottomNav._items[i].tab),
            ),
          ),
      ],
    );
  }
}

/// 바 안쪽 치수와 탭별 칸 위치 계산. 활성도(0~1)로 칸 폭을 보간하고, 남는 폭을 칸 사이에
/// 고르게 나눈다(예전 `MainAxisAlignment.spaceBetween` 과 같은 배치).
class _NavGeometry {
  _NavGeometry({
    required this.scale,
    required this.labels,
    required TextStyle textStyle,
    required TextScaler textScaler,
    required TextDirection textDirection,
  }) : innerWidth = (335 - 24) * scale,
       innerHeight = 48 * scale {
    final inactive = AppBottomNav._inactiveSize * scale;
    // 활성 칸이 가질 수 있는 최대폭 — 나머지 칸이 inactive 폭으로 들어가고도 남는 만큼.
    final maxActive = innerWidth - (AppBottomNav._items.length - 1) * inactive;
    labelWidths = [];
    activeWidths = [];
    for (final label in labels) {
      final painter = TextPainter(
        text: TextSpan(text: label, style: textStyle),
        textDirection: textDirection,
        textScaler: textScaler,
        maxLines: 1,
      )..layout();
      final natural = painter.width;
      painter.dispose();
      // 패딩 16 + 아이콘 24 + 간격 8 + 라벨 + 패딩 16. 길면 라벨을 줄인다(말줄임).
      final fixed = (16 + 24 + 8 + 16) * scale;
      final width = (fixed + natural).clamp(inactive, maxActive);
      activeWidths.add(width);
      labelWidths.add(width - fixed < 0 ? 0 : width - fixed);
    }
  }

  final double scale;
  final List<String> labels;
  final double innerWidth;
  final double innerHeight;
  late final List<double> labelWidths;
  late final List<double> activeWidths;

  List<Rect> itemRects(List<double> activity) {
    final inactive = AppBottomNav._inactiveSize * scale;
    final n = activity.length;
    final widths = [
      for (var i = 0; i < n; i++)
        inactive + (activeWidths[i] - inactive) * activity[i].clamp(0.0, 1.0),
    ];
    final used = widths.fold<double>(0, (a, b) => a + b);
    final gap = n > 1 ? (innerWidth - used) / (n - 1) : 0.0;
    final rects = <Rect>[];
    var x = 0.0;
    for (var i = 0; i < n; i++) {
      rects.add(Rect.fromLTWH(x, 0, widths[i], innerHeight));
      x += widths[i] + (gap < 0 ? 0 : gap);
    }
    return rects;
  }
}

/// 한 탭 칸. [activity] 가 0 이면 아이콘만 있는 정사각 chip, 1 이면 라벨이 펼쳐진 pill 안쪽이다.
/// pill 배경은 칸이 아니라 바가 한 장으로 그린다(옮겨 가는 것은 그 한 장이다).
class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.icon,
    required this.label,
    required this.scale,
    required this.activity,
    required this.labelWidth,
    required this.onTap,
  });

  final String icon;
  final String label;
  final double scale;
  final double activity;
  final double labelWidth;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final iconSize = 24 * scale;
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: LayoutBuilder(
        builder: (context, box) {
          // 아이콘: 가운데(비활성) → 왼쪽 패딩 16(활성).
          final iconLeft =
              (box.maxWidth - iconSize) / 2 * (1 - activity) +
              16 * scale * activity;
          return ClipRect(
            child: Stack(
              children: [
                Positioned(
                  left: iconLeft,
                  top: (box.maxHeight - iconSize) / 2,
                  // 24 격자 안에 시각 크기를 맞춘다 — 하트처럼 캔버스를 가득 채우는 아이콘은
                  // 같은 24 박스에 그리면 다른 아이콘보다 커 보여서 [_iconFit] 만큼 줄인다.
                  child: SizedBox(
                    width: iconSize,
                    height: iconSize,
                    child: Center(
                      child: SvgPicture.asset(
                        icon,
                        width: iconSize * AppBottomNav._iconFit(icon),
                        height: iconSize * AppBottomNav._iconFit(icon),
                        colorFilter: ColorFilter.mode(
                          Color.lerp(
                            AppColors.narDark200,
                            AppColors.narGray400,
                            activity.clamp(0.0, 1.0),
                          )!,
                          BlendMode.srcIn,
                        ),
                      ),
                    ),
                  ),
                ),
                if (activity > 0)
                  Positioned(
                    left: (16 + 24 + 8) * scale,
                    top: (box.maxHeight - 24 * scale) / 2,
                    width: labelWidth,
                    child: Opacity(
                      opacity: activity.clamp(0.0, 1.0),
                      child: Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        softWrap: false,
                        style: _AppBottomNavState._labelStyle(scale),
                      ),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// 하단 네비의 글래스 바탕.
///
/// 외부 글래스 패키지 없이 Flutter 기본 요소만 쓴다: [BackdropFilter] 로 뒤 화면을
/// 흐리게 하고(블러+채도), [AppColors.narNavBg] 색을 얹고, 위쪽이 밝고 아래쪽이
/// 옅은 1px 그라데이션 테두리로 유리 모서리를 낸다.
///
/// 셰이더 굴절 방식(`liquid_glass_renderer`)을 걷어낸 이유: 바 하나가 매 프레임
/// 지오메트리 이미지·saveLayer 를 여러 번 만들어 스크롤이 무거웠고, 면적 0 프레임에서
/// 'Invalid image dimensions.' 로 죽었다(Sentry WARDING-APP-FLUTTER-A). 이 구현은 셰이더가
/// 없어 면적 0 이어도 안전하고, 블러 영역은 바 크기(335x72) 하나뿐이다.
class _GlassBar extends StatelessWidget {
  const _GlassBar({required this.scale, required this.child});

  final double scale;
  final Widget child;

  /// 뒤 화면 블러 강도(sigma). 이전 설정(blur 12)과 같은 체감이 되도록 맞췄다.
  static const double _blurSigma = 12;

  /// 채도 1.1 배(이전 `saturation: 1.1`). 블러 뒤에 적용한다.
  static const List<double> _saturation = [
    1.2127, -0.2349, -0.0228, 0, 0, //
    -0.0873, 1.0651, -0.0228, 0, 0, //
    -0.0873, -0.2349, 1.3222, 0, 0, //
    0, 0, 0, 1, 0, //
  ];

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(38 * scale);
    return ClipRRect(
      borderRadius: radius,
      child: BackdropFilter(
        filter: ImageFilter.compose(
          outer: const ColorFilter.matrix(_saturation),
          inner: ImageFilter.blur(
            sigmaX: _blurSigma,
            sigmaY: _blurSigma,
            tileMode: TileMode.clamp,
          ),
        ),
        child: CustomPaint(
          foregroundPainter: _GlassRimPainter(radius: 38 * scale),
          child: DecoratedBox(
            decoration: const BoxDecoration(color: AppColors.narNavBg),
            child: child,
          ),
        ),
      ),
    );
  }
}

/// 유리 모서리 테두리. 위에서 아래로 밝음 → 투명으로 옅어지는 1px 선.
class _GlassRimPainter extends CustomPainter {
  const _GlassRimPainter({required this.radius});

  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final rect = (Offset.zero & size).deflate(0.5);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          AppColors.narText.withValues(alpha: 0.32),
          AppColors.narText.withValues(alpha: 0.06),
          AppColors.narText.withValues(alpha: 0.14),
        ],
      ).createShader(rect);
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, Radius.circular(radius - 0.5)),
      paint,
    );
  }

  @override
  bool shouldRepaint(_GlassRimPainter old) => old.radius != radius;
}

/// 스크롤 방향을 보고 [AppBottomNav] 의 축소 여부를 들고 있는 컨트롤러.
///
/// 화면마다 스크롤 주체가 달라(ListView·SingleChildScrollView·컨트롤러 없음)
/// [ScrollController] 를 넘겨받는 대신 [ScrollNotification] 을 듣는다.
/// 스크롤 영역을 [NotificationListener] 로 감싸 [handleNotification] 에 연결하고,
/// [AppBottomNav] 는 이 컨트롤러를 구독해 [AppBottomNav.compact] 를 받는다.
///
/// 화면 State 에서 만들고 [dispose] 해 쓴다:
/// ```dart
/// final _navShrink = BottomNavShrinkController();
/// // build:
/// NotificationListener<ScrollNotification>(
///   onNotification: _navShrink.handleNotification,
///   child: ...,
/// )
/// ListenableBuilder(
///   listenable: _navShrink,
///   builder: (_, _) => AppBottomNav(..., compact: _navShrink.compact),
/// )
/// ```
class BottomNavShrinkController extends ChangeNotifier {
  /// 축소/복귀를 뒤집는 데 필요한 최소 스크롤 이동량(px).
  /// 손떨림 수준의 움직임으로 크기가 깜빡이지 않게 한다.
  static const double _toggleDelta = 12;

  /// 웹 스크롤 통지에서 이보다 큰 한 번의 이동은 점프로 보고 무시한다(px).
  static const double _jumpPx = 1200;

  bool _compact = false;
  double _accumulated = 0;

  /// 탭이 바뀔 때 부른다 — 이전 탭의 스크롤 기준·축소 상태를 버리고 원래 크기로 돌아간다.
  void reset() {
    _accumulated = 0;
    _lastWebY = null;
    _set(false);
  }

  /// 지금 축소 상태인지.
  bool get compact => _compact;

  void _set(bool value) {
    if (_compact == value) return;
    _compact = value;
    notifyListeners();
  }

  /// [NotificationListener.onNotification] 에 그대로 넘긴다.
  /// 알림을 소비하지 않으므로(항상 false) 다른 리스너에도 그대로 전파된다.
  /// 웹 본문의 스크롤 위치(px)로 축소 여부를 정한다 — 네이티브 스크롤 알림과 같은 규칙
  /// ([handleNotification])이다. 웹뷰는 [ScrollNotification] 을 내지 않으므로 브리지가 `y` 를 준다.
  /// 맨 위(`y <= 1`)면 항상 원래 크기로 돌아간다.
  void handleScrollY(double y) {
    final previous = _lastWebY;
    _lastWebY = y;
    if (y <= 1) {
      _accumulated = 0;
      _set(false);
      return;
    }
    if (previous == null) return;
    final delta = y - previous;
    // 한 프레임에 이렇게 크게 움직이는 것은 손가락이 아니라 코드의 점프(목록 앵커 복원 등)다 —
    // 누적에 넣으면 로드하자마자 네비가 줄어든다.
    if (delta.abs() > _jumpPx) {
      _accumulated = 0;
      return;
    }
    _applyDelta(delta);
  }

  double? _lastWebY;

  /// 같은 방향으로 연속해 움직인 양만 누적하고, 방향이 바뀌면 리셋한다. [delta] > 0 이 아래로 스크롤.
  void _applyDelta(double delta) {
    if (delta == 0) return;
    final scrolledDown = delta > 0;
    if (scrolledDown == (_accumulated > 0)) {
      _accumulated += delta;
    } else {
      _accumulated = delta;
    }
    if (_accumulated.abs() < _toggleDelta) return;
    _set(_accumulated > 0);
  }

  bool handleNotification(ScrollNotification n) {
    // 가로 스크롤(경기일정 주간 페이저 등)은 무시한다.
    if (n.metrics.axis != Axis.vertical) return false;
    if (n is! ScrollUpdateNotification) return false;

    final delta = n.scrollDelta;
    if (delta == null) return false;

    // reverse:true 인 목록(경기리스트 오름차순 정렬)은 offset 증가가 화면상
    // '위로 올라감'이라 방향이 뒤집힌다. 실제로 어느 쪽으로 밀었는지는
    // axisDirection 으로 판단한다(reverse 면 up).
    final reversed = n.metrics.axisDirection == AxisDirection.up;
    final scrolledDown = reversed ? delta < 0 : delta > 0;

    // 맨 위(=목록 시작)에서는 항상 원래 크기로 둔다. 오버스크롤 튕김으로
    // 작아지는 걸 막는다. reverse 목록에서는 offset 최대치가 목록 시작이다.
    final atTop = reversed
        ? n.metrics.pixels >= n.metrics.maxScrollExtent - 1
        : n.metrics.pixels <= n.metrics.minScrollExtent + 1;
    if (atTop) {
      _accumulated = 0;
      _set(false);
      return false;
    }

    // 같은 방향으로 연속해 움직인 양만 누적하고, 방향이 바뀌면 리셋한다.
    if (scrolledDown == (_accumulated > 0)) {
      _accumulated += scrolledDown ? delta.abs() : -delta.abs();
    } else {
      _accumulated = scrolledDown ? delta.abs() : -delta.abs();
    }

    if (_accumulated.abs() < _toggleDelta) return false;
    _set(_accumulated > 0);
    return false;
  }
}
