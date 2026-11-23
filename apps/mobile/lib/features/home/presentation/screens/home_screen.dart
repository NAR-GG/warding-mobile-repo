import 'package:warding/features/player_rating/domain/review_item.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:warding/core/ui/app_bottom_nav.dart';
import 'package:warding/features/cheer_ad/presentation/widgets/cheer_ad_banner.dart';
import 'package:warding/features/cheer_ad/presentation/widgets/cheer_ad_popup.dart';
import 'package:warding/features/guide/presentation/widgets/guide_popup.dart';
import 'package:warding/core/ui/nar_badge.dart';
import 'package:warding/core/ui/nar_banner.dart';
import 'package:warding/l10n/app_localizations.dart';
import 'package:warding/core/theme/app_colors.dart';
import 'package:warding/features/community/domain/community_remote_post.dart';
import 'package:warding/features/notice/domain/notice.dart';
import 'package:warding/core/util/tab_route.dart';
import 'package:warding/features/home/presentation/viewmodels/home_viewmodel.dart';
import 'package:warding/features/community/presentation/screens/post_detail_screen.dart';
import 'package:warding/features/match_detail/presentation/widgets/match_detail_team_rating_section.dart';
import 'package:warding/features/match_list/presentation/screens/match_list_screen.dart';
import 'package:warding/features/my_players/presentation/screens/my_players_screen.dart';
import 'package:warding/app/navigation/webview_open.dart';
import 'package:warding/app/navigation/webview_routes.dart';
import 'package:warding/features/notice/presentation/screens/notice_detail_screen.dart';
import 'package:warding/features/player_rating/presentation/screens/player_rating_screen.dart';
import 'package:warding/features/schedule/presentation/screens/schedule_screen.dart';
import 'package:warding/features/subscription/presentation/screens/subscription_screen.dart';
import 'package:warding/features/subscription/presentation/screens/subscription_settings_screen.dart';

import 'package:warding/features/home/presentation/widgets/home_community_section.dart';
import 'package:warding/features/home/presentation/widgets/home_content_section.dart';
import 'package:warding/features/home/presentation/widgets/home_review_section.dart';
import 'package:warding/features/home/presentation/widgets/home_solo_rank_section.dart';
import 'package:warding/features/home/presentation/widgets/home_standings_section.dart';
import 'package:warding/features/home/presentation/widgets/home_today_matches_section.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/app/navigation/tab_navigation.dart';

/// 홈 화면 — 구독 선수 솔랭 상태 · 오늘 경기 · 순위표 · 커뮤니티 · 콘텐츠 ·
/// 평점 한줄평 6개 섹션 + 하단 네비 '홈' 탭에 해당한다.
///
/// 앱 진입점(스플래시·로그인·온보딩 완료 이후 첫 화면)이기도 하다.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  final HomeViewModel _viewModel = HomeViewModel();
  final BottomNavShrinkController _navShrink = BottomNavShrinkController();

  /// 배너 탭 — 스케줄 화면과 같은 공지 상세로 연다.
  void _openNotice(Notice notice) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: AnalyticsPage.noticeDetail),
        builder: (_) =>
            NoticeDetailScreen(notice: notice, showListButton: true),
      ),
    );
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // 사용 가이드 팝업. 앱 진입 화면이 홈이라 여기서 띄운다(일정 탭에서 옮김).
    // 가이드 팝업이 뜬 세션에서는 응원 광고 팝업을 건너뛴다(가이드가 우선).
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) return;
      await maybeShowGuidePopup(context);
      if (!guidePopupShownThisSession && mounted) {
        maybeShowCheerAdPopup(context);
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _viewModel.dispose();
    _navShrink.dispose();
    super.dispose();
  }

  /// 앱이 포그라운드로 돌아오면 홈을 다시 불러오고 솔랭 5초 폴링을 재개한다
  /// (최근에 불렀으면 refreshOnResume 은 건너뜀). 백그라운드로 가면 폴링만
  /// 멈춘다 — 화면이 안 보이는 동안 네트워크를 계속 쓸 이유가 없다.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _viewModel.refreshOnResume();
      _viewModel.resumeSoloPolling();
    } else if (state == AppLifecycleState.paused) {
      _viewModel.pauseSoloPolling();
    }
  }

  /// "커뮤니티 전체" — 커뮤니티 탭으로 전환한다. push 하면 탭 루트가 쌓인다.
  void _openCommunity() {
    // 커뮤니티는 웹뷰다. 분기를 복사하지 않고 탭 전환 창구를 쓴다.
    replaceWithTabScreen(context, AppNavTab.community);
  }

  /// 커뮤니티 글 타일 — 게시글 상세로 이동한다. 삭제·수정 결과를 홈 목록에도
  /// 반영한다(커뮤니티 탭과 같은 방식).
  Future<void> _openPost(CommunityRemotePost post) async {
    final result = await Navigator.of(context).push<PostDetailResult>(
      MaterialPageRoute<PostDetailResult>(
        settings: const RouteSettings(name: AnalyticsPage.postDetail),
        builder: (_) => PostDetailScreen(postId: post.id),
      ),
    );
    if (result == null || !mounted) return;
    if (result.removed) {
      _viewModel.removeCommunityPost(post.id);
    } else if (result.updated != null) {
      _viewModel.applyCommunityPostUpdate(result.updated!);
    }
  }

  /// 평점 한줄평 타일 — 그 선수의 평점 상세(한줄평 목록)로 바로 이동한다.
  /// `gameId`·`participantId`·`playerId` 가 모두 있어야 라우팅할 수 있다.
  void _openReview(ReviewItem review) {
    final gameId = review.gameId;
    final participantId = review.participantId;
    final playerId = review.playerId;
    if (gameId == null ||
        gameId.isEmpty ||
        participantId == null ||
        playerId == null) {
      return;
    }
    final side = review.teamSide?.toUpperCase() == 'RED'
        ? BadgeSide.red
        : BadgeSide.blue;
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: AnalyticsPage.playerRating),
        builder: (_) => PlayerRatingScreen(
          player: PlayerRating(
            name: review.playerName,
            position: '',
            rating: review.stars.toDouble(),
            raterCount: 0,
            participantId: participantId,
            playerId: playerId,
          ),
          teamName: review.teamCode,
          teamCode: review.teamCode,
          side: side,
          gameId: gameId,
          participantId: participantId,
          playerId: playerId,
          highlightRatingId: review.ratingId,
        ),
      ),
    );
  }

  /// 오늘 경기 "일정 전체" — 일정 탭으로 전환한다(spec 사용자 흐름 4).
  void _openSchedule() {
    Navigator.of(context).pushReplacement(tabRoute(const ScheduleScreen()));
  }

  /// 월즈 순위표 "전체 대진" — 경기 리스트 탭으로 전환한다. 월즈 전용
  /// 대진표 화면이 따로 없어 하단 네비 '리스트' 탭과 같은 경로를 쓴다.
  void _openMatchList() {
    Navigator.of(context).pushReplacement(tabRoute(const MatchListScreen()));
  }

  /// "구독 N명 전체"·조용한 상태 줄 — 내 선수 화면. push 라서 뒤로가기가
  /// 홈으로 돌아온다(spec 사용자 흐름 3). 그 사이 선수가 솔랭을 시작·종료했을
  /// 수 있어 돌아오면 홈 솔랭 상태를 다시 불러온다(알림함과 같은 방식).
  Future<void> _openMyPlayers() async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: AnalyticsPage.myPlayers),
        builder: (_) => const MyPlayersScreen(),
      ),
    );
    await _viewModel.refreshSoloOnReturn();
  }

  /// 월즈 솔랭 화면. 거기서 구독을 바꿀 수 있어 돌아오면 구독 목록까지 다시 부른다.
  Future<void> _openWorlds() async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        // 내 선수와 **다른 이름**이다. 같은 화면 코드를 쓰지만 사용자에게는
        // 다른 화면이고, 같은 이름이면 `page_view` 가 합쳐져 월즈 솔랭 진입을
        // 따로 볼 수 없다.
        settings: const RouteSettings(name: AnalyticsPage.worldsSolo),
        builder: (_) => const MyPlayersScreen(worlds: true),
      ),
    );
    await _viewModel.refreshSubscriptionsOnReturn();
  }

  /// 선수 페이지(웹). **응원 컨트롤러를 넘기지 못한다** — 네이티브는 홈의
  /// `SoloCheerController` 를 공유해 카드와 응원 수가 함께 움직였는데, 웹은
  /// 그 객체를 못 받는다. 대신 돌아올 때 솔랭 카드와 구독 목록을 다시 불러
  /// 맞춘다(웹 1단계는 응원을 보내지 못해 어긋날 일도 적다).
  Future<void> _openPlayer(int playerId) async {
    await openWebRoute(
      context,
      route: playerRoute,
      params: {'id': '$playerId'},
      analyticsPage: AnalyticsPage.playerDetail,
    );
    if (!mounted) return;
    await _viewModel.refreshSoloOnReturn();
    await _viewModel.refreshSubscriptionsOnReturn();
  }

  /// 마이구독 탭으로 전환한다. 벨이 여기로 온다(비회원은 그 화면이 로그인
  /// 안내를 띄운다).
  ///
  /// 벨은 원래 알림함(NotificationScreen)으로 갔는데, 하단 네비에서
  /// 마이구독 탭을 뺀 자리를 대신하도록 2026-09-29에 바꿨다. 알림함 진입
  /// 경로는 이 벨 하나뿐이었으므로 당분간 화면 안에서 열 방법이 없다.
  ///
  /// 목적지를 다시 바꾸면 벨 배지 범위도 함께 맞춘다 —
  /// [HomeViewModel.unreadNotificationCount] 는 이 화면의 피드와 같은
  /// 범위(전체)로 세고 있다.
  void _openSubscription() {
    Navigator.of(context).pushReplacement(tabRoute(const SubscriptionScreen()));
  }

  /// 구독 0명 빈 카드의 "선수 구독하기" — 실제로 선수를 고르는 구독 설정
  /// 화면으로 바로 보낸다(마이구독 목록 화면을 거치지 않는다). 돌아오면
  /// 구독 목록·솔랭 상태를 다시 불러온다 — 안 그러면 방금 구독한 선수가
  /// 반영되지 않고 빈 카드가 그대로 남는다.
  Future<void> _openSubscriptionSettings() async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: AnalyticsPage.subscriptionSettings),
        builder: (_) => const SubscriptionSettingsScreen(),
      ),
    );
    await _viewModel.refreshSubscriptionsOnReturn();
  }

  /// 하단 네비 탭 선택. '홈'을 제외한 탭이면 해당 화면으로 전환한다.
  void _onTabSelected(AppNavTab tab) =>
      handleNavTabSelected(context, AppNavTab.home, tab);

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final width = MediaQuery.of(context).size.width;
    final scale = width.clamp(320.0, 430.0) / 375;

    return Scaffold(
      backgroundColor: AppColors.narDark800,
      body: SafeArea(
        child: Stack(
          children: [
            ListenableBuilder(
              listenable: _viewModel,
              builder: (context, _) => Column(
                children: [
                  _TopBar(
                    scale: scale,
                    unreadCount: _viewModel.unreadNotificationCount,
                    onBellTap: _openSubscription,
                  ),
                  if (_viewModel.bannerVisible)
                    NarBanner(
                      scale: scale,
                      icon: Text('📢', style: TextStyle(fontSize: 16 * scale)),
                      text:
                          _viewModel.promotedNotice?.title ??
                          l.homeNoticeDefault,
                      // 배너는 promotedNotice 가 있을 때만 보이므로 보통 열 공지가 있다.
                      onTap: _viewModel.promotedNotice == null
                          ? null
                          : () => _openNotice(_viewModel.promotedNotice!),
                      onClose: _viewModel.dismissBanner,
                    ),
                  Expanded(
                    child: NotificationListener<ScrollNotification>(
                      onNotification: _navShrink.handleNotification,
                      child: SingleChildScrollView(
                        // 좌우 여백은 각 섹션이 스스로 20*scale 패딩을 두른다 —
                        // 칩 줄(NarChipMultiSelect)은 가로 스크롤 영역이라 자체
                        // horizontalPadding(홈은 20)을 받으므로, 여기서 일괄로
                        // 좌우 패딩을 주면 겹쳐서 더 좁아 보인다.
                        padding: EdgeInsets.only(
                          top: 16 * scale,
                          // 떠 있는 하단 네비(72*scale + 바닥 26 + 간격 8)에
                          // 안 가리도록 나머지 화면들과 같은 계산을 쓴다.
                          bottom: 72 * scale + 34,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            HomeSoloRankSection(
                              viewModel: _viewModel,
                              scale: scale,
                              onOpenMyPlayers: _openMyPlayers,
                              onSubscribe: _openSubscriptionSettings,
                              onOpenWorlds: _openWorlds,
                              onOpenPlayer: _openPlayer,
                            ),
                            // 오늘 경기가 없으면 섹션이 통째로 사라지는데
                            // (HomeTodayMatchesSection), 앞뒤 SizedBox 는 그대로
                            // 남아 간격이 두 배로 벌어졌다. 섹션과 그 앞 간격을
                            // 묶어서 함께 없앤다.
                            if (_viewModel.todayMatchesSorted.isNotEmpty ||
                                _viewModel.todayMatchesLoading) ...[
                              SizedBox(height: 28 * scale),
                              HomeTodayMatchesSection(
                                viewModel: _viewModel,
                                scale: scale,
                                onSeeSchedule: _openSchedule,
                              ),
                            ],
                            SizedBox(height: 28 * scale),
                            HomeStandingsSection(
                              viewModel: _viewModel,
                              scale: scale,
                              onSeeAllBracket: _openMatchList,
                            ),
                            CheerAdBanner(
                              placement: 'home',
                              scale: scale,
                              topPadding: 16,
                              // 홈의 다른 섹션들과 같은 좌우 여백(20).
                              horizontalPadding: 20,
                            ),
                            SizedBox(height: 28 * scale),
                            HomeCommunitySection(
                              viewModel: _viewModel,
                              scale: scale,
                              onSeeAllCommunity: _openCommunity,
                              onTapPost: _openPost,
                            ),
                            // 평점 한줄평이 없으면 섹션이 통째로 사라지는데
                            // (HomeReviewSection), 오늘 경기와 같은 이유로 앞
                            // 간격을 함께 묶어서 없앤다.
                            if (_viewModel.reviews.isNotEmpty ||
                                _viewModel.reviewsLoading) ...[
                              SizedBox(height: 28 * scale),
                              HomeReviewSection(
                                viewModel: _viewModel,
                                scale: scale,
                                onTapReview: _openReview,
                              ),
                            ],
                            SizedBox(height: 28 * scale),
                            HomeContentSection(
                              viewModel: _viewModel,
                              scale: scale,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            // 공용 하단 네비 — 바닥에서 26px 띄움 (다른 탭 화면들과 동일)
            Positioned(
              left: 0,
              right: 0,
              bottom: 26,
              child: ListenableBuilder(
                listenable: _navShrink,
                builder: (context, _) => AppBottomNav(
                  currentTab: AppNavTab.home,
                  onTabSelected: _onTabSelected,
                  compact: _navShrink.compact,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 로고 + 알림 벨. 배지는 커뮤니티 알림함 미읽음 수이고 0 이면 숨긴다.
class _TopBar extends StatelessWidget {
  const _TopBar({
    required this.scale,
    required this.unreadCount,
    required this.onBellTap,
  });

  final double scale;
  final int unreadCount;
  final VoidCallback onBellTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: 20 * scale,
        vertical: 12 * scale,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          SvgPicture.asset('assets/images/warding.svg', height: 20 * scale),
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onBellTap,
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 36 * scale,
                  height: 36 * scale,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    color: AppColors.narBgTertiary,
                    shape: BoxShape.circle,
                  ),
                  child: SvgPicture.asset(
                    'assets/icons/bell.svg',
                    width: 18 * scale,
                    height: 18 * scale,
                    colorFilter: const ColorFilter.mode(
                      AppColors.narText,
                      BlendMode.srcIn,
                    ),
                  ),
                ),
                if (unreadCount > 0)
                  Positioned(
                    top: -2 * scale,
                    right: -2 * scale,
                    child: Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: 4.5 * scale,
                        vertical: 1.5 * scale,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.liveAccent,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: AppColors.narDark800,
                          width: 2 * scale,
                        ),
                      ),
                      child: Text(
                        unreadCount > 99 ? '99+' : '$unreadCount',
                        style: TextStyle(
                          fontFamily: 'Pretendard',
                          fontWeight: FontWeight.w700,
                          fontSize: 9.5 * scale,
                          color: AppColors.narText,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
