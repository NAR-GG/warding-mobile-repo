// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Vietnamese (`vi`).
class AppLocalizationsVi extends AppLocalizations {
  AppLocalizationsVi([String locale = 'vi']) : super(locale);

  @override
  String get homeShortsAll => 'Tất cả';

  @override
  String get homeShortsTeam => 'Đội cổ vũ';

  @override
  String get homeCheerAdTitle => 'Đăng ký quảng cáo Warding';

  @override
  String get homeCheerAdSubtitle =>
      'Hãy đăng thông điệp của bạn lên ứng dụng Warding';

  @override
  String get homeShortsEmpty => 'Chưa có Shorts phù hợp với điều kiện';

  @override
  String get homeShortsTeamUnset =>
      'Đặt đội cổ vũ trong Trang cá nhân để xem Shorts của đội bạn';

  @override
  String get homeShortsShowAll => 'Xem tất cả';

  @override
  String get shortsFeedWatchOnYoutube => 'Xem trên YouTube';

  @override
  String get shortsFeedUnavailable => 'Không thể phát video';

  @override
  String get shortsFeedOpenYoutube => 'Mở trên YouTube';

  @override
  String get shortsFeedRetry => 'Thử lại';

  @override
  String get shortsFeedEnd => 'Bạn đã xem hết rồi';

  @override
  String get shortsFeedEndHint => 'Khám phá thêm tin tức khác ở Trang chủ';

  @override
  String get shortsFeedClose => 'Đóng';

  @override
  String get matchList => 'Danh sách trận';

  @override
  String get season => 'Mùa giải';

  @override
  String get league => 'Giải đấu';

  @override
  String get select => 'Chọn';

  @override
  String get confirm => 'Xác nhận';

  @override
  String get spoilerPrevention => 'Chống spoil';

  @override
  String get filter => 'Bộ lọc';

  @override
  String get team => 'Đội';

  @override
  String get sort => 'Sắp xếp';

  @override
  String get all => 'Tất cả';

  @override
  String get cancel => 'Hủy';

  @override
  String get delete => 'Xóa';

  @override
  String get playerRatingTitle => 'Điểm tuyển thủ';

  @override
  String get liveEvent => 'Sự kiện trực tiếp';

  @override
  String get matchDetailTitle => 'Chi tiết trận đấu';

  @override
  String get myReviewTimeJustNow => 'Vừa xong';

  @override
  String playerMinutesAgo(int minutes) {
    return '$minutes phút trước';
  }

  @override
  String playerHoursAgo(int hours) {
    return '$hours giờ trước';
  }

  @override
  String playerDaysAgo(int days) {
    return '$days ngày trước';
  }

  @override
  String get subscriptionFeedDeleteFailed => 'Không thể xóa.';

  @override
  String get subscriptionSettingsTitle => 'Cài đặt đăng ký';

  @override
  String get player => 'Tuyển thủ';

  @override
  String get subscribing => 'Đã đăng ký';

  @override
  String get subscribe => 'Đăng ký';

  @override
  String get soloRank => 'Solo Rank';

  @override
  String notificationsSoloStartTitle(String playerName) {
    return 'Tuyển thủ $playerName đã bắt đầu một ván xếp hạng';
  }

  @override
  String notificationsSoloStartBody(
    String champion,
    String particle,
    String queueType,
  ) {
    return 'Đang chơi $queueType với $champion$particle';
  }

  @override
  String notificationsSoloEndTitle(String playerName) {
    return 'Tuyển thủ $playerName đã kết thúc một ván xếp hạng';
  }

  @override
  String notificationsSoloEndResult(
    String champion,
    String particle,
    String result,
  ) {
    return '$result với $champion$particle';
  }

  @override
  String notificationsSoloEndNoResult(String champion) {
    return 'Kết thúc trận với $champion';
  }

  @override
  String get notificationsSoloWin => 'Thắng';

  @override
  String get notificationsSoloLose => 'Thua';

  @override
  String notificationsSoloMinutes(int minutes) {
    return '$minutes phút';
  }

  @override
  String get withdraw => 'Xóa tài khoản';

  @override
  String get mySubscriptionSettingTitle => 'Cài đặt đăng ký của tôi';

  @override
  String get matchListSettingTitle => 'Cài đặt danh sách trận';

  @override
  String get calendarSettingTitle => 'Cài đặt lịch';

  @override
  String get accountSettingTitle => 'Cài đặt tài khoản';

  @override
  String get notice => 'Thông báo';

  @override
  String get adGuideTitle => 'Quảng cáo';

  @override
  String mypageCurrentVersion(String version) {
    return '(Phiên bản hiện tại $version)';
  }

  @override
  String get logout => 'Đăng xuất';

  @override
  String get profileEditTitle => 'Chỉnh sửa hồ sơ';

  @override
  String get myActivityTitle => 'Hoạt động của tôi';

  @override
  String get loginFailed => 'Đăng nhập thất bại. Vui lòng thử lại sau.';

  @override
  String get appleLogin => 'Đăng nhập bằng Apple';

  @override
  String get kakaoLogin => 'Đăng nhập bằng Kakao';

  @override
  String get naverLogin => 'Đăng nhập bằng Naver';

  @override
  String get googleLogin => 'Đăng nhập bằng Google';

  @override
  String get guestStart => 'Bắt đầu với tư cách khách';

  @override
  String get easyLogin => 'Đăng nhập nhanh';

  @override
  String get skipButton => 'Bỏ qua';

  @override
  String get startWarding => 'Bắt đầu với Warding';

  @override
  String get next => 'Tiếp theo';

  @override
  String get preferredLeague => 'Giải đấu yêu thích';

  @override
  String get preferredTeam => 'Đội yêu thích';

  @override
  String get preferredPlayer => 'Tuyển thủ yêu thích';

  @override
  String get notificationPermission => 'Quyền thông báo';

  @override
  String get favoriteLeagueQuestion => 'Bạn thường xem giải đấu nào?';

  @override
  String get leagueLoadFailed => 'Không thể tải danh sách giải đấu';

  @override
  String get favoriteTeamQuestion => 'Hãy chọn đội bạn cổ vũ nhất';

  @override
  String get domesticTeamNote => 'Dựa trên các đội LCK trong nước.';

  @override
  String get teamLoadFailed => 'Không thể tải danh sách đội';

  @override
  String get favoritePlayerQuestion => 'Hãy chọn các tuyển thủ bạn cổ vũ';

  @override
  String get domesticPlayerNote =>
      'Dựa trên các đội LCK trong nước. (Có thể chọn nhiều)';

  @override
  String get playerLoadFailed => 'Không thể tải thông tin tuyển thủ';

  @override
  String get noPlayerInfo => 'Chưa có thông tin tuyển thủ';

  @override
  String get teamSelect => 'Chọn đội';

  @override
  String get notificationQuestion =>
      'Bạn có muốn nhận sự kiện và thông báo từ \'Warding\' không?';

  @override
  String get notificationConsentMessage =>
      'Khi đồng ý nhận, bạn sẽ nhận được thông báo về sự kiện, trận đấu, đội và tuyển thủ.';

  @override
  String get readyComplete => 'Đã sẵn sàng!';

  @override
  String get enjoyMessage =>
      'Đừng bỏ lỡ các trận đấu của\nđội và tuyển thủ bạn cổ vũ nữa nhé.';

  @override
  String get deny => 'Không cho phép';

  @override
  String get allow => 'Cho phép';

  @override
  String get retry => 'Thử lại';

  @override
  String get selected => 'Đã chọn';

  @override
  String get navHome => 'Trang chủ';

  @override
  String get navSchedule => 'Lịch đấu';

  @override
  String get navMatchList => 'Danh sách trận';

  @override
  String get navMyPlayer => 'Tuyển thủ của tôi';

  @override
  String get navCommunity => 'Cộng đồng';

  @override
  String get navSubscription => 'Đăng ký của tôi';

  @override
  String get navMyPage => 'Cá nhân';

  @override
  String get defaultCancel => 'Hủy';

  @override
  String get defaultConfirm => 'Xác nhận';

  @override
  String get fallbackPlayer => 'Tuyển thủ';

  @override
  String get fallbackChampionInfo => 'Đang kiểm tra thông tin tướng';

  @override
  String get liveMatchNotification => 'Thông báo trận trực tiếp';

  @override
  String get watchBroadcastFallback => 'Xem trực tiếp';

  @override
  String get matchAlarmDragon => 'Rồng';

  @override
  String matchDetailSubDragon(String sub) {
    return 'Rồng $sub';
  }

  @override
  String get matchAlarmBaron => 'Baron';

  @override
  String get matchAlarmTower => 'Trụ';

  @override
  String get matchAlarmInhibitor => 'Nhà lính';

  @override
  String get matchDetailNexus => 'Nexus';

  @override
  String get subscriptionFeedLoadFailed => 'Không thể tải thông báo.';

  @override
  String get updateAvailableTitle => 'Thông báo cập nhật';

  @override
  String get updateAvailableMessage =>
      'Đã có phiên bản mới.\nVui lòng cập nhật lên phiên bản mới nhất.';

  @override
  String get updateNow => 'Cập nhật';

  @override
  String get guideExit => 'Thoát hướng dẫn';

  @override
  String get guide1Section => 'Đăng ký của tôi';

  @override
  String get guide1Headline =>
      'Đừng bỏ lỡ trận của đội yêu thích và solo rank của tuyển thủ';

  @override
  String get guide1Description =>
      'Đội và tuyển thủ bạn chọn khi làm quen sẽ được tự động đăng ký.';

  @override
  String get guide1CalloutPage => '1. Tại trang Đăng ký của tôi';

  @override
  String get guide1CalloutSettings => '2. Chạm vào biểu tượng cài đặt đăng ký!';

  @override
  String get guide2Description =>
      'Nếu bạn còn đội hay tuyển thủ muốn cổ vũ, có thể thêm bất cứ lúc nào trong cài đặt Đăng ký của tôi.';

  @override
  String get guide3Section => 'Trang cá nhân';

  @override
  String get guide3Headline => 'Tùy chỉnh thông báo trận đấu và solo rank';

  @override
  String get guide3Description =>
      'Bạn có thể tùy chỉnh chi tiết thông báo cho đội và tuyển thủ mình cổ vũ.';

  @override
  String get guide5Headline => 'Tùy chỉnh Warding theo ý bạn';

  @override
  String get guide5Description =>
      'Dùng chế độ Không làm phiền, đặt ngày bắt đầu tuần của lịch và nhiều tính năng khác để dùng ứng dụng tiện hơn.';

  @override
  String get guide6Section => 'Widget màn hình nền, widget trực tiếp';

  @override
  String get guide6Headline => 'Nhiều widget Warding cho bạn lựa chọn';

  @override
  String get guide6Description =>
      'Tận dụng widget lịch, widget trực tiếp và widget màn hình nền để dùng Warding trọn vẹn.';

  @override
  String get guide6Footnote =>
      '(Hình ảnh trên chỉ mang tính minh họa. Màn hình thực tế có thể khác.)';

  @override
  String get guide2CalloutAuto =>
      '1. Tự động đăng ký đội bạn chọn khi làm quen';

  @override
  String get guide2CalloutAdd => '2. Có thể đăng ký thêm đội bạn muốn!';

  @override
  String get guide3CalloutMypage => '1. Tại Trang cá nhân';

  @override
  String get guide3CalloutDisplay =>
      '2. Chạm Cài đặt màn hình > Đăng ký của tôi!';

  @override
  String get communityCommentReply => 'Phản hồi';

  @override
  String get communityPostLike => 'Thích';

  @override
  String communityPostStatsViews(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    return 'Lượt xem $countString';
  }

  @override
  String get mypageTerms => 'Điều khoản dịch vụ';

  @override
  String get mypagePrivacy => 'Chính sách quyền riêng tư';

  @override
  String loginConsentNotice(String terms, String privacy) {
    return 'Khi đăng nhập, bạn đồng ý với $terms và $privacy';
  }

  @override
  String get communityLoadFailed => 'Không thể tải bài viết.';

  @override
  String get webviewLoadFailed =>
      'Không thể tải màn hình. Vui lòng kiểm tra kết nối mạng.';

  @override
  String get webviewLoadGoBack => 'Quay lại';

  @override
  String get notificationsReadAll => 'Đánh dấu đã đọc tất cả';

  @override
  String get notificationsTitle => 'Thông báo cộng đồng';

  @override
  String get notificationsEmpty => 'Chưa có thông báo';
}
