import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:warding_assets/warding_assets.dart';
import 'package:warding_tokens/app_colors.dart';
import 'package:warding_tokens/app_dimens.dart';

/// 공용 버튼 종류.
enum CommonButtonVariant {
  /// 기본 — 전체 폭 그라데이션 버튼.
  primary,

  /// 라이트 — 전체 폭 솔리드 버튼(온보딩 '완료/다음' 등).
  /// 활성: 밝은 배경(narButton1Bg) + 어두운 텍스트 / 비활성: 다크 배경 + 회색 텍스트.
  light,

  /// 로그아웃 — 다크 배경(narBgTertiary) + logout 아이콘, 내용 폭 컴팩트 버튼.
  logout,

  /// 다크 — 다크 배경(narBgTertiary) + 흰 텍스트, 아이콘 없는 컴팩트 버튼 (예: 리뷰보기).
  dark,

  /// 텍스트 — 배경 없는 컴팩트 텍스트 버튼 (예: 회원탈퇴/리뷰삭제).
  text,
}

/// 앱 공용 버튼.
///
/// [variant] 로 종류를 고른다.
/// - [CommonButtonVariant.primary] : 전체 폭 그라데이션. [onPressed] 가 null 이면
///   비활성(배경 반투명 다크 / 텍스트 [AppColors.narDark300]).
/// - [CommonButtonVariant.logout] : 다크 배경 + logout 아이콘, 내용 폭.
/// - [CommonButtonVariant.text] : 배경 없는 텍스트 버튼.
class CommonButton extends StatelessWidget {
  const CommonButton({
    super.key,
    required this.label,
    this.onPressed,
    this.variant = CommonButtonVariant.primary,
    this.scale = 1.0,
  });

  /// 버튼 라벨.
  final String label;

  /// 탭 콜백. null 이면 비활성 상태가 된다(primary 기준).
  final VoidCallback? onPressed;

  /// 버튼 종류.
  final CommonButtonVariant variant;

  /// 디자인 시안 대비 스케일.
  final double scale;

  /// 비활성 상태 배경색 (#101113CC).

  @override
  Widget build(BuildContext context) {
    switch (variant) {
      case CommonButtonVariant.logout:
        return _buildCompact(
          background: AppColors.narBgTertiary,
          textColor: AppColors.narText,
          icon: SvgPicture.asset(
            WardingIcons.logout,
            width: AppDimens.componentCommonButtonIconSize * scale,
            height: AppDimens.componentCommonButtonIconSize * scale,
          ),
        );
      case CommonButtonVariant.dark:
        return _buildCompact(
          background: AppColors.narBgTertiary,
          textColor: AppColors.narText,
        );
      case CommonButtonVariant.text:
        return _buildCompact(textColor: AppColors.narTextTertiary);
      case CommonButtonVariant.light:
        return _buildLight();
      case CommonButtonVariant.primary:
        return _buildPrimary();
    }
  }

  /// 라이트 — 전체 폭 솔리드 버튼.
  /// 활성: narButton1Bg + narButton1Text / 비활성: narDark600 + narDark300.
  Widget _buildLight() {
    final enabled = onPressed != null;

    return GestureDetector(
      onTap: onPressed,
      child: Container(
        width: double.infinity,
        height: AppDimens.componentCommonButtonHeight * scale,
        padding: EdgeInsets.symmetric(
          horizontal: AppDimens.componentCommonButtonPaddingX * scale,
          vertical: AppDimens.componentCommonButtonPaddingY * scale,
        ),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimens.radiusLg * scale),
          color: enabled ? AppColors.narButton1Bg : AppColors.narDark600,
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: WardingFonts.pretendard,
            fontWeight: FontWeight.w400,
            fontSize: AppDimens.componentCommonButtonFontSize * scale,
            height: 48 / 18,
            letterSpacing: 0,
            color: enabled ? AppColors.narButton1Text : AppColors.narDark300,
          ),
        ),
      ),
    );
  }

  /// 기본 — 전체 폭 그라데이션 버튼.
  Widget _buildPrimary() {
    final enabled = onPressed != null;

    return GestureDetector(
      onTap: onPressed,
      child: Container(
        width: double.infinity,
        height: AppDimens.componentCommonButtonHeight * scale,
        padding: EdgeInsets.symmetric(
          horizontal: AppDimens.componentCommonButtonPaddingX * scale,
          vertical: AppDimens.componentCommonButtonPaddingY * scale,
        ),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimens.radiusLg * scale),
          gradient: enabled ? AppColors.narBg : null,
          color: enabled ? null : AppColors.narButtonDisabledBg,
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: WardingFonts.pretendard,
            fontWeight: FontWeight.w400,
            fontSize: AppDimens.componentCommonButtonFontSize * scale,
            height: 48 / 18,
            letterSpacing: 0,
            color: enabled ? AppColors.naverText : AppColors.narDark300,
          ),
        ),
      ),
    );
  }

  /// 컴팩트 버튼(logout/text 공용) — 내용 폭, padding 5/20, radius 10.
  /// [background] 가 null 이면 배경 없음, [icon] 이 있으면 라벨 앞에 gap 4 로 배치.
  Widget _buildCompact({
    required Color textColor,
    Color? background,
    Widget? icon,
  }) {
    return GestureDetector(
      onTap: onPressed,
      child: Container(
        height: AppDimens.componentCommonButtonCompactHeight * scale,
        padding: EdgeInsets.symmetric(
          horizontal: AppDimens.spaceLg * scale,
          vertical: AppDimens.componentCommonButtonCompactPaddingY * scale,
        ),
        // 내용 폭일 땐 영향 없고, Expanded 로 늘렸을 땐 내용을 가운데 정렬.
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(AppDimens.componentCommonButtonCompactRadius * scale),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            if (icon != null) ...[icon, SizedBox(width: 4 * scale)],
            Text(
              label,
              style: TextStyle(
                fontFamily: WardingFonts.pretendard,
                fontWeight: FontWeight.w500,
                fontSize: AppDimens.componentCommonButtonCompactFontSize * scale,
                height: 25 / 14,
                color: textColor,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
