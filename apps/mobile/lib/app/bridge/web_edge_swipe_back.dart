import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

const double kEdgeSwipeWidth = 20;
const double kEdgeSwipeTriggerDistance = 48;
const double kEdgeSwipeDirectionRatio = 1.5;

const String kSwipeBackScript =
    'window.__wardingSwipeBack && window.__wardingSwipeBack();';

const String kSystemBackScript =
    'typeof window.__wardingSwipeBack === "function" && window.__wardingSwipeBack() === true';

bool get systemBackIntercepted =>
    defaultTargetPlatform == TargetPlatform.android;

bool get edgeSwipeBackSupported => defaultTargetPlatform == TargetPlatform.iOS;

class WebEdgeSwipeBack extends StatefulWidget {
  const WebEdgeSwipeBack({super.key, required this.onSwipeBack});

  final VoidCallback onSwipeBack;

  @override
  State<WebEdgeSwipeBack> createState() => _WebEdgeSwipeBackState();
}

class _WebEdgeSwipeBackState extends State<WebEdgeSwipeBack> {
  Offset? _start;
  bool _fired = false;

  void _onDown(PointerDownEvent event) {
    _start = event.position;
    _fired = false;
  }

  void _onMove(PointerMoveEvent event) {
    final start = _start;
    if (start == null || _fired) return;
    final delta = event.position - start;
    final horizontal =
        delta.dx > kEdgeSwipeTriggerDistance &&
        delta.dx.abs() > delta.dy.abs() * kEdgeSwipeDirectionRatio;
    if (!horizontal) return;
    _fired = true;
    widget.onSwipeBack();
  }

  void _onEnd(PointerEvent event) {
    _start = null;
  }

  @override
  Widget build(BuildContext context) {
    if (!edgeSwipeBackSupported) return const SizedBox.shrink();
    return Positioned(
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
    );
  }
}
