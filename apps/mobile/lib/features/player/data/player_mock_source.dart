import 'package:warding/features/player/domain/player_detail.dart';
import 'package:warding/features/player/data/player_repository.dart';

/// 선수 페이지 목업(`HOME_MOCKS=true` 일 때만 쓰인다). 실제 응답과 같은 JSON 을
/// fromJson 으로 통과시켜 파싱까지 함께 확인한다.
///
/// - 솔랭 중: 홈 목업의 라이브 선수(1 Faker, 2 Chovy, 101 Canyon, 102 ShowMaker).
///   나머지는 쉬는 중(⑧-2).
class MockPlayerSource implements PlayerSource {
  const MockPlayerSource();

  static const Map<int, (String, String, String)> _players = {
    1: ('Faker', 'T1', 'MID'),
    2: ('Chovy', 'GEN', 'MID'),
    11: ('Oner', 'T1', 'JUNGLE'),
    12: ('Ruler', 'HLE', 'BOTTOM'),
    101: ('Canyon', 'GEN', 'JUNGLE'),
    102: ('ShowMaker', 'DK', 'MID'),
    103: ('Kanavi', 'HLE', 'JUNGLE'),
    104: ('Doran', 'T1', 'TOP'),
  };
  static const Set<int> _liveIds = {1, 2, 101, 102};

  static String _iso(DateTime t) =>
      '${t.toUtc().add(const Duration(hours: 9)).toIso8601String().split('.').first}+09:00';

  @override
  Future<PlayerDetail> fetchDetail(int playerId) async {
    final (name, team, role) = _players[playerId] ?? ('Faker', 'T1', 'MID');
    final now = DateTime.now();
    final tomorrow22 = DateTime(now.year, now.month, now.day + 1, 22);
    return PlayerDetail.fromJson({
      'playerId': playerId,
      'playerName': name,
      'playerImageUrl': '',
      'role': role,
      'teamId': 1,
      'teamCode': team,
      'teamName': team,
      'teamImageUrl': '',
      // 홈 목업의 "구독 선수 솔랭 중"·끝난 경기 선수는 구독 중이어야 앞뒤가 맞는다.
      'subscribed': playerId < 100,
      'startEnabled': true,
      'endEnabled': false,
      'live': _liveIds.contains(playerId)
          ? {
              'championName': '아리',
              'championImageUrl': '',
              'startedAt': _iso(now.subtract(const Duration(seconds: 1122))),
              'platform': 'NA1',
              'cheerTotal': 1284,
              'cheerMine': 0,
            }
          : null,
      'lastGame': {
        'championName': '아리',
        'championImageUrl': '',
        'win': true,
        'kills': 10,
        'deaths': 2,
        'assists': 5,
        'durationSeconds': 1920,
        'endedAt': _iso(now.subtract(const Duration(hours: 2))),
      },
      'nextMatch': {
        'matchId': '115660540726095015',
        'leagueName': 'WORLDS',
        'stage': '스위스 4라운드',
        'scheduledAt': _iso(tomorrow22),
        'bestOf': 1,
        'team': {
          'teamCode': team,
          'teamName': team,
          'teamImageUrl': '',
          'wins': 2,
          'losses': 1,
        },
        'opponent': {
          'teamCode': 'HLE',
          'teamName': 'HLE',
          'teamImageUrl': '',
          'wins': 2,
          'losses': 1,
        },
        'stakeLabel': '이기면 8강 진출',
      },
      'stats': {
        'subscriberCount': 12480,
        'cheers7d': 8214,
      },
    });
  }

  @override
  Future<PlayerSoloRank> fetchSoloRank(int playerId) async {
    final now = DateTime.now();
    final results = [
      true, true, false, true, true, false, true, true, false, true, //
      true, false, true, true, true, true, false, true, true, true,
    ];
    const champs = ['오로라', '탈리야', '아리', '오로라', '탈리야'];
    return PlayerSoloRank.fromJson({
      'accounts': [
        {
          'platform': 'NA1',
          'region': 'NA',
          'riotId': 'Hide in bush#NYKR',
          'tier': 'Challenger 1,204LP',
          'live': _liveIds.contains(playerId),
        },
        {
          'platform': 'KR',
          'region': 'KR',
          'riotId': 'Hide on bush#KR1',
          'tier': null,
          'live': false,
        },
      ],
      'recent': {
        'games': 20,
        'wins': 14,
        'losses': 6,
        'avgKills': 5.8,
        'avgDeaths': 2.6,
        'avgAssists': 7.6,
        'kda': 5.1,
        'gamesPerDay': 2.9,
        'avgDurationSeconds': 1740,
        'results': results,
      },
      'champions': [
        for (final (n, g, w, k) in [
          ('아리', 5, 4, 5.5),
          ('아지르', 4, 3, 7.1),
          ('오로라', 4, 3, 4.5),
          ('탈리야', 2, 2, 10.0),
          ('오리아나', 2, 1, 5.2),
        ])
          {
            'championName': n,
            'championImageUrl': '',
            'games': g,
            'wins': w,
            'kda': k,
          },
      ],
      'metPlayers': [
        {
          'playerId': 223,
          'playerName': 'Zeka',
          'playerImageUrl': '',
          'teamCode': 'HLE', // 목업 다음 경기 상대 — "다음 상대" 태그
          'teamImageUrl': '',
          'sameTeamGames': 0,
          'sameTeamWins': 0,
          'opponentGames': 2,
          'opponentWins': 2,
          'opponentLosses': 0,
          'lastMetAt': _iso(now.subtract(const Duration(days: 3))),
        },
        {
          'playerId': 2,
          'playerName': 'Chovy',
          'playerImageUrl': '',
          'teamCode': null,
          'teamImageUrl': null,
          'sameTeamGames': 1,
          'sameTeamWins': 1,
          'opponentGames': 3,
          'opponentWins': 1,
          'opponentLosses': 2,
          'lastMetAt': _iso(now.subtract(const Duration(hours: 2))),
        },
      ],
      'games': [
        for (var i = 0; i < 20; i++)
          {
            'gameId': 'NA1_${5000 - i}',
            'championName': champs[i % champs.length],
            'championImageUrl': '',
            'win': results[19 - i],
            'kills': 3 + i % 9,
            'deaths': 1 + i % 4,
            'assists': 4 + i % 8,
            'durationSeconds': 1500 + i * 37,
            'endedAt': _iso(now.subtract(Duration(minutes: 12 + i * 170))),
            'cheerTotal': i < 5 ? 1284 - i * 211 : 0,
          },
      ],
    });
  }
}
