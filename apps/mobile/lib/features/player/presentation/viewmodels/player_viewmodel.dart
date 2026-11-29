import 'package:warding/features/solo_rank/data/solo_rank_sources.dart';
import 'package:warding/features/solo_rank/domain/solo_rank_models.dart';
import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:warding/core/error/failure_exception.dart';
import 'package:warding/features/player/domain/player_detail.dart';
import 'package:warding/features/subscription/domain/player_subscription.dart';
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/app/di_container.dart';
import 'package:warding/features/match_detail/domain/repositories/match_subscription_repository.dart';
import 'package:warding/features/player/data/player_repository.dart';
import 'package:warding/features/subscription/domain/repositories/subscription_repository.dart';
import 'package:warding/core/util/analytics.dart';
import 'package:warding/core/util/analytics_events.dart';
import 'package:warding/features/solo_rank/presentation/viewmodels/solo_cheer_controller.dart';
import 'package:warding/features/solo_rank/domain/solo_rank_rules.dart';
import 'package:warding/features/my_players/presentation/viewmodels/my_players_viewmodel.dart';

/// 선수 페이지 상태. 헤더(상세)·솔랭 기록을 한 번에 불러온다.
///
/// 응원은 홈과 같은 [SoloCheerController] 를 넘겨받아 카운트를 맞춘다. 넘겨받지
/// 못하면 자기 컨트롤러를 만들고 닫힐 때 정리한다.
class PlayerViewModel extends ChangeNotifier implements PlayerSheetSource {
  PlayerViewModel({
    required this.playerId,
    PlayerSource? source,
    SoloCheerController? cheers,
    SubscriptionRepository? subscriptions,
    MatchSubscriptionRepository? matchSubscriptions,
    Future<bool> Function()? isLoggedIn,
  }) : _source = source ?? defaultPlayerSource(),
       _ownsCheers = cheers == null,
       cheers = cheers ?? SoloCheerController(source: defaultCheerSource()),
       _subscriptions = subscriptions ?? di<SubscriptionRepository>(),
       _matchSubscriptions =
           matchSubscriptions ?? di<MatchSubscriptionRepository>(),
       _isLoggedIn = isLoggedIn ?? _defaultLoggedIn;

  final int playerId;
  final PlayerSource _source;
  final bool _ownsCheers;
  final SoloCheerController cheers;
  final SubscriptionRepository _subscriptions;
  final MatchSubscriptionRepository _matchSubscriptions;
  final Future<bool> Function() _isLoggedIn;

  static Future<bool> _defaultLoggedIn() async {
    try {
      final jwt = await AuthService.instance.jwt;
      return jwt != null && jwt.isNotEmpty;
    } catch (_) {
      return true; // Keychain 을 못 읽은 건 로그아웃이 아니다.
    }
  }

  bool _disposed = false;

  PlayerDetail? detail;
  PlayerSoloRank? solo;
  bool loading = true;

  /// 상세 조회 실패. [notFound] 면 없는 선수.
  bool failed = false;
  bool notFound = false;

  /// 최근 솔랭 기록은 이미 받아 둔 목록이라 "더 보기"로 한 번에 전부 편다.
  bool soloGamesExpanded = false;

  /// 다음 경기 알림 구독 여부.
  bool matchAlarmOn = false;

  /// 응원 집계 키 — 홈과 같은 키를 써야 카운트가 맞는다.
  String get cheerKey =>
      SoloRankClassification.soloKey(detail?.playerName ?? '');

  Future<void> load() async {
    failed = false;
    soloGamesExpanded = false;
    notFound = false;
    _notify();
    final detailF = _source.fetchDetail(playerId);
    final soloF = _source.fetchSoloRank(playerId);
    try {
      detail = await detailF;
    } on PlayerNotFound {
      notFound = true;
      failed = true;
    } catch (e) {
      debugPrint('[Player] 상세 조회 실패: $e');
      failed = true;
    }
    // 솔랭 기록은 실패해도 페이지는 연다 — 그 구역만 빈 상태가 된다.
    try {
      solo = await soloF;
    } catch (e) {
      debugPrint('[Player] 솔랭 탭 조회 실패: $e');
    }
    loading = false;
    _syncCheers();
    _notify();
    unawaited(_loadMatchAlarm());
  }

  void _syncCheers() {
    final d = detail;
    final live = d?.live;
    if (d == null || live == null) return;
    cheers.sync(
      cheerKey,
      total: live.cheerTotal,
      mine: live.cheerMine,
      playerId: d.playerId,
    );
  }

  Timer? _livePollTimer;
  bool _livePollInFlight = false;

  /// 홈 솔랭 카드와 같은 5초 폴링 — 다른 팬 응원 수와 진행 중 여부를 갱신한다.
  /// 상세만 다시 부른다(솔랭 기록은 판이 끝나야 바뀐다). 화면이 보일 때만 돌린다.
  void startLivePolling() {
    _livePollTimer?.cancel();
    _livePollTimer = Timer.periodic(
      const Duration(seconds: 5),
      (_) => refreshLive(),
    );
  }

  void stopLivePolling() => _livePollTimer?.cancel();

  /// 상세를 다시 읽어 큰 카드(진행 중·응원 수)를 갱신한다. 실패하면 그대로 둔다.
  Future<void> refreshLive() async {
    if (_livePollInFlight || _disposed) return;
    _livePollInFlight = true;
    try {
      detail = await _source.fetchDetail(playerId);
      _syncCheers();
      _notify();
    } catch (e) {
      debugPrint('[Player] 실시간 갱신 실패: $e');
    } finally {
      _livePollInFlight = false;
    }
  }

  Future<void> _loadMatchAlarm() async {
    final matchId = detail?.nextMatch?.matchId;
    if (matchId == null || matchId.isEmpty || !await _isLoggedIn()) return;
    try {
      final ids = (await _matchSubscriptions.subscribedMatchIds())
          .getOrElse((f) => throw FailureException(f));
      matchAlarmOn = ids.contains(matchId);
      _notify();
    } catch (_) {
      // 조회 실패 시 미구독으로 둔다.
    }
  }

  void expandSoloGames() {
    soloGamesExpanded = true;
    _notify();
  }

  /// 비회원 여부 — 경기 알림 벨이 시트를 띄우기 전에 확인한다.
  Future<bool> isLoggedIn() => _isLoggedIn();

  MatchSubscriptionRepository get matchSubscriptions => _matchSubscriptions;

  /// 경기 알림 시트 흐름이 끝난 뒤의 구독 여부를 반영한다.
  void setMatchAlarmOn(bool value) {
    if (matchAlarmOn == value) return;
    matchAlarmOn = value;
    _notify();
  }

  // ── 선수 구독 시트([PlayerSheetSource]) ─────────────────────────────

  @override
  MyPlayerEntry? sheetEntry(int playerId) {
    final d = detail;
    if (d == null || d.playerId != playerId) return null;
    final live = d.liveAsHome;
    final last = d.lastGame;
    final ended = last?.endedAt?.toLocal();
    final now = DateTime.now();
    final today =
        ended != null &&
        ended.year == now.year &&
        ended.month == now.month &&
        ended.day == now.day;
    return MyPlayerEntry(
      player: PlayerSubscription(
        playerId: d.playerId,
        playerName: d.playerName,
        playerImageUrl: d.playerImageUrl ?? '',
        role: d.role,
        teamId: 0,
        teamCode: d.teamCode,
        teamName: d.teamName,
        teamImageUrl: d.teamImageUrl ?? '',
        subscribed: d.subscribed,
        startEnabled: d.startEnabled,
        endEnabled: d.endEnabled,
      ),
      status: live != null
          ? MyPlayerStatus.liveSolo
          : today
          ? MyPlayerStatus.playedToday
          : MyPlayerStatus.quiet,
      live: live,
      finished: live == null && today
          ? FinishedSoloPlayer(
              name: d.playerName,
              teamCode: d.teamCode,
              won: last!.win,
              minutesAgo: now.difference(ended).inMinutes.clamp(0, 1 << 30),
              durationMinutes: last.durationSeconds ~/ 60,
            )
          : null,
    );
  }

  /// 구독/해제 — 화면을 먼저 바꾸고 실패하면 되돌린다.
  @override
  Future<void> setSubscribed(
    int playerId,
    bool subscribed, {
    bool startEnabled = true,
    bool endEnabled = true,
  }) async {
    final before = detail;
    if (before == null) return;
    detail = before.copyWith(
      subscribed: subscribed,
      startEnabled: startEnabled,
      endEnabled: endEnabled,
    );
    _notify();
    try {
      if (subscribed) {
        (await _subscriptions.subscribePlayer(playerId))
          .getOrElse((f) => throw FailureException(f));
        // 서버 기본값(시작 ON·종료 OFF)과 다를 때만 토글을 맞춘다.
        if (!startEnabled || endEnabled) {
          (await _subscriptions.updatePlayerAlarm(
            playerId,
            startEnabled: startEnabled,
            endEnabled: endEnabled,
          ))
          .getOrElse((f) => throw FailureException(f));
        }
      } else {
        (await _subscriptions.unsubscribePlayer(playerId))
          .getOrElse((f) => throw FailureException(f));
      }
      // API 성공 후에 찍는다.
      Analytics.track(AnalyticsEvent.subscribeButtonClick, {
        AnalyticsProp.locationPage: AnalyticsPage.playerDetail,
        AnalyticsProp.targetType: AnalyticsValue.player,
        AnalyticsProp.playerId: playerId,
        AnalyticsProp.isOn: subscribed,
        if (subscribed) AnalyticsProp.alarmStart: startEnabled,
        if (subscribed) AnalyticsProp.alarmEnd: endEnabled,
      });
    } catch (e) {
      debugPrint('[Player] 구독 변경 실패: $e');
      detail = before;
      _notify();
    }
  }

  @override
  Future<void> setAlarms(
    int playerId, {
    required bool startEnabled,
    required bool endEnabled,
  }) async {
    final before = detail;
    if (before == null) return;
    detail = before.copyWith(
      startEnabled: startEnabled,
      endEnabled: endEnabled,
    );
    _notify();
    try {
      (await _subscriptions.updatePlayerAlarm(
        playerId,
        startEnabled: startEnabled,
        endEnabled: endEnabled,
      ))
          .getOrElse((f) => throw FailureException(f));
    } catch (e) {
      debugPrint('[Player] 알림 토글 변경 실패: $e');
      detail = before;
      _notify();
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _livePollTimer?.cancel();
    if (_ownsCheers) {
      unawaited(cheers.flushAll());
      cheers.dispose();
    }
    super.dispose();
  }
}
