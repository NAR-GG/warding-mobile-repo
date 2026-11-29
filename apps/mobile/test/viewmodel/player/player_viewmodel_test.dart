import 'package:warding/features/solo_rank/data/solo_rank_sources.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/player/domain/player_detail.dart';
import 'package:warding/features/player/data/player_mock_source.dart';
import 'package:warding/features/player/presentation/widgets/player_next_match_card.dart';
import 'package:warding/features/solo_rank/presentation/viewmodels/solo_cheer_controller.dart';
import 'package:warding/features/my_players/presentation/viewmodels/my_players_viewmodel.dart';
import 'package:warding/features/player/presentation/viewmodels/player_viewmodel.dart';

PlayerViewModel _vm(int id, {SoloCheerController? cheers}) => PlayerViewModel(
  playerId: id,
  source: const MockPlayerSource(),
  cheers: cheers,
  isLoggedIn: () async => false,
);

void main() {
  test('솔랭 중 선수 — 상세·솔랭 기록을 읽고 응원 수를 공유 컨트롤러에 합친다', () async {
    final cheers = SoloCheerController(source: MockCheerSource());
    final vm = _vm(1, cheers: cheers);
    await vm.load();

    expect(vm.detail!.live, isNotNull);
    expect(vm.detail!.nextMatch!.bestOf, 1);
    expect(vm.solo!.games, hasLength(20));
    // 홈과 같은 키(이름)로 합쳐 홈 카드와 숫자가 같다.
    expect(cheers.totalOf('Faker'), 1284);
    vm.dispose();
    cheers.dispose();
  });

  test('실시간 갱신(폴링)은 상세를 다시 읽어 응원 수를 합친다', () async {
    final cheers = SoloCheerController(source: MockCheerSource());
    final vm = _vm(1, cheers: cheers);
    await vm.refreshLive();
    expect(vm.detail!.live, isNotNull);
    expect(cheers.totalOf('Faker'), 1284);
    vm.dispose();
    cheers.dispose();
  });

  test('구독 시트 엔트리 — 상세의 구독·알림 토글과 솔랭 상태를 옮긴다', () async {
    final live = _vm(1);
    await live.load();
    final e = live.sheetEntry(1)!;
    expect(e.player.subscribed, isTrue);
    expect(e.player.startEnabled, isTrue);
    expect(e.status, MyPlayerStatus.liveSolo);
    expect(live.sheetEntry(999), isNull);
    live.dispose();

    final resting = _vm(103);
    await resting.load();
    expect(resting.sheetEntry(103)!.player.subscribed, isFalse);
    expect(resting.sheetEntry(103)!.status, isNot(MyPlayerStatus.liveSolo));
    resting.dispose();
  });

  test('prod 실측 — UTC(Z) 시각도 읽는다', () {
    final m = PlayerNextMatch.fromJson({
      'matchId': '1',
      'scheduledAt': '2026-10-24T23:00:00Z',
      'bestOf': 1,
    });
    expect(
      m.scheduledAt!.isAtSameMomentAs(DateTime.utc(2026, 10, 24, 23)),
      isTrue,
    );
  });

  test('D-day 는 달력 날짜로 센다', () {
    final now = DateTime(2026, 10, 25, 23, 50);
    expect(daysUntil(DateTime(2026, 10, 26, 0, 10), now), 1);
    expect(daysUntil(DateTime(2026, 10, 25, 22), now), 0);
    expect(daysUntil(DateTime(2026, 10, 24, 22), now), isNull);
  });

  test('솔랭에서 만난 선수 — 없으면 빈 목록, 팀은 null 가능', () {
    expect(PlayerSoloRank.fromJson({}).metPlayers, isEmpty);
    final m = PlayerSoloRank.fromJson({
      'metPlayers': [
        {
          'playerId': 223,
          'playerName': 'Zeka',
          'teamCode': null,
          'sameTeamGames': 1,
          'sameTeamWins': 1,
          'opponentGames': 2,
          'opponentWins': 2,
          'opponentLosses': 0,
          'lastMetAt': '2026-10-24T01:42:33+09:00',
        },
      ],
    }).metPlayers.single;
    expect(m.teamCode, isNull);
    expect(m.opponentWins, 2);
    expect(m.lastMetAt, DateTime.utc(2026, 10, 23, 16, 42, 33));
  });
}
