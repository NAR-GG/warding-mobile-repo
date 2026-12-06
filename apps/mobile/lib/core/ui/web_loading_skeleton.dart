import 'package:flutter/material.dart';

import 'package:warding/core/theme/app_colors.dart';
import 'package:warding/core/ui/nar_skeleton.dart';

/// 웹뷰가 새 문서를 받는 동안 네이티브가 덮는 범용 스켈레톤.
///
/// **왜 네이티브가 그려야 하나** — iOS WKWebView 는 서버가 스트리밍한 첫 청크(웹의 `loading.tsx`)를
/// 문서 로드가 끝나기 전에는 화면에 그리지 않는다(시뮬레이터에서 첫 청크 20KB 를 먼저 보내고
/// 4초 뒤 나머지를 보내는 서버로 측정: 진행률이 30% 에 닿고 가림막을 걷어도 로드가 끝날 때까지
/// 빈 화면이었다). 그래서 앱이 새 문서를 통째로 로드하는 구간(탭 첫 진입, push 화면)에서는 웹
/// 스켈레톤이 보이지 않는다. 웹 안에서 링크를 눌러 이동하는 경우에는 웹 스켈레톤이 정상으로 뜬다.
///
/// 화면마다 모양이 다르므로 **어느 화면에도 어긋나지 않는 범용 모양**이다 — 머리말 줄과
/// 카드 몇 장. 화면별 스켈레톤은 웹(`apps/web` 의 `loading.tsx`)이 맡는다.
class WebLoadingSkeleton extends StatelessWidget {
  const WebLoadingSkeleton({super.key, this.showBack = false});

  /// push 로 열린 화면이면 true — 뒤로가기 자리를 그린다.
  final bool showBack;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    final scale = width.clamp(320.0, 430.0) / 375;

    Widget card(double h) => Padding(
      padding: EdgeInsets.symmetric(horizontal: 20 * scale),
      child: NarSkeletonBox(width: double.infinity, height: h * scale, radius: 12 * scale),
    );

    return ColoredBox(
      color: AppColors.narDark800,
      child: NarSkeleton(
        child: SingleChildScrollView(
          physics: const NeverScrollableScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                height: 56 * scale,
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 20 * scale),
                  child: Row(
                    children: [
                      if (showBack) ...[
                        NarSkeletonBox(width: 24 * scale, height: 24 * scale, radius: 12 * scale),
                        SizedBox(width: 12 * scale),
                      ],
                      NarSkeletonBox(width: 140 * scale, height: 22 * scale, radius: 6 * scale),
                    ],
                  ),
                ),
              ),
              SizedBox(height: 8 * scale),
              card(180),
              SizedBox(height: 16 * scale),
              card(88),
              SizedBox(height: 12 * scale),
              card(88),
              SizedBox(height: 12 * scale),
              card(88),
            ],
          ),
        ),
      ),
    );
  }
}
