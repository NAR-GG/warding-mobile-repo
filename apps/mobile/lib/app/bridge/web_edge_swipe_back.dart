import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:webview_flutter/webview_flutter.dart';

const double kEdgeSwipeWidth = 20;

/// 가로로 이만큼 움직여야 "뒤로가기 드래그" 로 본다(그 전엔 세로 스크롤일 수도 있다).
const double kEdgeSwipeSlop = 10;
const double kEdgeSwipeDirectionRatio = 1.5;

/// 손을 뗐을 때 화면 폭의 이 비율 이상 끌었으면 뒤로 간다(iOS 기본 스와이프와 비슷하다).
const double kEdgeSwipeCommitFraction = 0.35;

/// 이 속도(px/s) 이상으로 튕기면 덜 끌어도 뒤로 간다.
const double kEdgeSwipeCommitVelocity = 600;

/// `{ animate: false }` — 웹의 역방향 페이지 전환을 끈다. 화면은 이미 손가락으로 밀려 나갔다.
/// 인자를 모르는 옛 웹은 무시하고 평소대로 전환한다.
const String kSwipeBackScript =
    'window.__wardingSwipeBack && window.__wardingSwipeBack({ animate: false });';

/// 지금 웹에 되돌아갈 곳이 있는가. `__wardingCanSwipeBack` 이 없는 옛 웹은 설치 여부로 판단한다.
const String kCanSwipeBackScript =
    '(function(){var w=window;'
    'if(typeof w.__wardingCanSwipeBack==="function")return w.__wardingCanSwipeBack()===true;'
    'return typeof w.__wardingSwipeBack==="function";})()';

const String kSystemBackScript =
    'typeof window.__wardingSwipeBack === "function" && window.__wardingSwipeBack() === true';

bool get systemBackIntercepted =>
    defaultTargetPlatform == TargetPlatform.android;

bool get edgeSwipeBackSupported => defaultTargetPlatform == TargetPlatform.iOS;

/// 웹뷰에 [kCanSwipeBackScript] 를 물어본다. 실패하면 false(드래그하지 않는다).
Future<bool> webCanSwipeBack(WebViewController controller) async {
  try {
    final r = await controller.runJavaScriptReturningResult(
      kCanSwipeBackScript,
    );
    return r == true || r == 1 || r == 'true';
  } catch (_) {
    return false;
  }
}

/// iOS 왼쪽 가장자리 스와이프 뒤로가기. [child](웹뷰)가 손가락을 따라 오른쪽으로 밀리고,
/// 놓으면 넘어간 만큼(또는 튕긴 속도)에 따라 끝까지 밀려 나가며 뒤로 가거나 제자리로 돌아온다.
///
/// 웹뷰 하나가 이전 화면까지 그릴 수는 없어서 밀려 난 자리에는 뒤 배경이 보이고,
/// 뒤로 간 뒤 새 화면은 페이드로 나타난다.
class WebEdgeSwipeBack extends StatefulWidget {
  const WebEdgeSwipeBack({
    super.key,
    required this.child,
    required this.canSwipeBack,
    required this.onSwipeBack,
    this.coverColor = const Color(0x00000000),
  });

  final Widget child;
  final Future<bool> Function() canSwipeBack;
  final Future<void> Function() onSwipeBack;

  /// 뒤로 간 직후 새 화면이 그려지는 동안 덮었다가 걷는 색(화면 배경과 같게 준다).
  final Color coverColor;

  @override
  State<WebEdgeSwipeBack> createState() => _WebEdgeSwipeBackState();
}

class _WebEdgeSwipeBackState extends State<WebEdgeSwipeBack>
    with TickerProviderStateMixin {
  late final AnimationController _slide;
  late final AnimationController _cover;

  Offset? _start;
  bool? _canBack;
  bool _dragging = false;
  bool _busy = false;
  VelocityTracker? _tracker;
  double _width = 1;

  @override
  void initState() {
    super.initState();
    _slide = AnimationController(vsync: this);
    _cover = AnimationController(vsync: this);
  }

  @override
  void dispose() {
    _slide.dispose();
    _cover.dispose();
    super.dispose();
  }

  void _onDown(PointerDownEvent event) {
    if (_busy) return;
    _start = event.position;
    _dragging = false;
    _canBack = null;
    _tracker = VelocityTracker.withKind(event.kind)
      ..addPosition(event.timeStamp, event.position);
    widget.canSwipeBack().then((v) {
      if (_start != null) _canBack = v;
    });
  }

  void _onMove(PointerMoveEvent event) {
    final start = _start;
    if (start == null || _busy) return;
    _tracker?.addPosition(event.timeStamp, event.position);
    final delta = event.position - start;
    if (!_dragging) {
      if (_canBack != true) return;
      final horizontal =
          delta.dx > kEdgeSwipeSlop &&
          delta.dx.abs() > delta.dy.abs() * kEdgeSwipeDirectionRatio;
      if (!horizontal) return;
      _dragging = true;
    }
    _slide.value = (delta.dx / _width).clamp(0.0, 1.0);
  }

  Future<void> _onEnd(PointerEvent event) async {
    final dragging = _dragging;
    final velocity = _tracker?.getVelocity().pixelsPerSecond.dx ?? 0;
    _start = null;
    _dragging = false;
    _tracker = null;
    if (!dragging) return;

    final commit =
        _slide.value >= kEdgeSwipeCommitFraction ||
        (velocity >= kEdgeSwipeCommitVelocity && _slide.value > 0.05);
    if (!commit) {
      await _slide.animateTo(
        0,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOutCubic,
      );
      return;
    }

    _busy = true;
    await _slide.animateTo(
      1,
      duration: const Duration(milliseconds: 160),
      curve: Curves.easeOut,
    );
    if (!mounted) return;
    // 밀려 나간 화면을 덮은 채 제자리로 되돌리고, 웹이 이전 화면을 그리는 동안 기다렸다 걷는다.
    _cover.value = 1;
    _slide.value = 0;
    await widget.onSwipeBack();
    if (!mounted) return;
    // ponytail: 새 화면이 그려졌는지 웹이 알려 주지 않아 앞 120ms 는 덮은 채 기다린다(Interval).
    // 늦게 그려지는 화면이 보이면 웹의 ready 신호를 기다리게 바꾼다.
    await _cover.animateTo(
      0,
      duration: const Duration(milliseconds: 300),
      curve: const Interval(0.4, 1, curve: Curves.easeOut),
    );
    _busy = false;
  }

  @override
  Widget build(BuildContext context) {
    if (!edgeSwipeBackSupported) return widget.child;
    return LayoutBuilder(
      builder: (context, constraints) {
        _width = constraints.maxWidth > 0 ? constraints.maxWidth : 1;
        return Stack(
          fit: StackFit.expand,
          children: [
            AnimatedBuilder(
              animation: _slide,
              builder: (context, child) => Transform.translate(
                offset: Offset(_slide.value * _width, 0),
                child: child,
              ),
              child: widget.child,
            ),
            AnimatedBuilder(
              animation: _cover,
              builder: (context, _) => _cover.value == 0
                  ? const SizedBox.shrink()
                  : IgnorePointer(
                      child: ColoredBox(
                        color: widget.coverColor.withValues(
                          alpha: widget.coverColor.a * _cover.value,
                        ),
                      ),
                    ),
            ),
            Positioned(
              left: 0,
              top: 0,
              bottom: 0,
              width: kEdgeSwipeWidth,
              child: Listener(
                behavior: HitTestBehavior.opaque,
                onPointerDown: _onDown,
                onPointerMove: _onMove,
                onPointerUp: _onEnd,
                onPointerCancel: _onEnd,
              ),
            ),
          ],
        );
      },
    );
  }
}
