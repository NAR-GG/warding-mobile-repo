import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/core/util/api_client.dart' as api;
import 'package:warding/features/onboarding/data/repositories/onboarding_repository_impl.dart';

http.Response _json(Object body, [int status = 200]) => http.Response(
  jsonEncode(body),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late OnboardingRepositoryImpl repo;

  setUp(() => repo = OnboardingRepositoryImpl());
  tearDown(() => api.setApiClientForTesting(null));

  group('fetchLeagues', () {
    test('리그 목록을 파싱한다', () async {
      Uri? url;
      api.setApiClientForTesting(
        MockClient((req) async {
          url = req.url;
          return _json([
            {'name': 'LCK', 'regionName': '대한민국', 'imageUrl': 'u'},
          ]);
        }),
      );

      final leagues = (await repo.fetchLeagues()).getOrElse((f) => fail('$f'));

      expect(url.toString(), ApiConfig.onboardingLeaguesUrl);
      expect(leagues.single.name, 'LCK');
      expect(leagues.single.regionName, '대한민국');
    });

    test('실패는 ServerFailure 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 502)));

      final failure = (await repo.fetchLeagues()).getLeft().toNullable();

      expect((failure! as ServerFailure).statusCode, 502);
    });

    test('배열이 아니면 ParseFailure 다', () async {
      api.setApiClientForTesting(MockClient((_) async => _json({'x': 1})));

      expect((await repo.fetchLeagues()).getLeft().toNullable(), isA<ParseFailure>());
    });
  });

  group('fetchTeams', () {
    final body = [
      {'id': 1, 'name': 'T1 Esports', 'code': 'T1', 'imageUrl': 'a'},
      {'id': 2, 'name': 'Gen.G', 'code': 'GEN', 'imageUrl': 'b'},
    ];

    test('팀 목록을 도메인으로 바꾼다', () async {
      api.setApiClientForTesting(MockClient((_) async => _json(body)));

      final teams = (await repo.fetchTeams()).getOrElse((f) => fail('$f'));

      expect(teams.map((t) => t.code), ['T1', 'GEN']);
      expect(teams.first.id, 1);
      expect(teams.first.imageUrl, 'a');
    });

    test('성공 결과는 캐시해 다시 요청하지 않는다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((_) async {
          calls++;
          return _json(body);
        }),
      );

      await repo.fetchTeams();
      final again = await repo.fetchTeams();

      expect(calls, 1);
      expect(again.getOrElse((f) => fail('$f')).length, 2);
    });

    test('동시에 부르면 요청 하나로 합친다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((_) async {
          calls++;
          return _json(body);
        }),
      );

      await Future.wait([repo.fetchTeams(), repo.fetchTeams()]);

      expect(calls, 1);
    });

    test('실패는 캐시하지 않아 다음 호출에서 다시 요청한다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((_) async {
          calls++;
          return calls == 1 ? http.Response('', 500) : _json(body);
        }),
      );

      final first = await repo.fetchTeams();
      final second = await repo.fetchTeams();

      expect(first.isLeft(), isTrue);
      expect(second.isRight(), isTrue);
      expect(calls, 2);
    });

    test('id 가 빠진 항목이 있으면 ParseFailure 다', () async {
      api.setApiClientForTesting(
        MockClient((_) async => _json([{'name': 'x'}])),
      );

      expect((await repo.fetchTeams()).getLeft().toNullable(), isA<ParseFailure>());
    });
  });

  group('fetchPlayers', () {
    test('year 와 teamId 를 쿼리로 보낸다', () async {
      Uri? url;
      api.setApiClientForTesting(
        MockClient((req) async {
          url = req.url;
          return _json([]);
        }),
      );

      await repo.fetchPlayers(year: 2026, teamId: 5);

      expect(url!.toString(), ApiConfig.onboardingPlayersUrl(year: 2026, teamId: 5));
      expect(url!.queryParameters, {'year': '2026', 'teamId': '5'});
    });

    test('teamId 가 없으면 쿼리에 싣지 않는다', () async {
      Uri? url;
      api.setApiClientForTesting(
        MockClient((req) async {
          url = req.url;
          return _json([]);
        }),
      );

      await repo.fetchPlayers(year: 2026);

      expect(url!.queryParameters, {'year': '2026'});
    });

    test('포지션순(탑 정글 미드 원딜 서포터 기타)으로 정렬하고 같은 포지션은 이름순이다', () async {
      api.setApiClientForTesting(
        MockClient(
          (_) async => _json([
            {'id': 1, 'name': 'Sup', 'role': 'SUPPORT'},
            {'id': 2, 'name': 'Zed', 'role': 'mid'},
            {'id': 3, 'name': 'Bot', 'role': 'ADC'},
            {'id': 4, 'name': 'Adam', 'role': 'MID'},
            {'id': 5, 'name': 'Top', 'role': 'top'},
            {'id': 6, 'name': 'Unknown', 'role': ''},
            {'id': 7, 'name': 'Jug', 'role': 'Jungle'},
          ]),
        ),
      );

      final players = (await repo.fetchPlayers(year: 2026)).getOrElse(
        (f) => fail('$f'),
      );

      expect(players.map((p) => p.name), [
        'Top',
        'Jug',
        'Adam',
        'Zed',
        'Bot',
        'Sup',
        'Unknown',
      ]);
    });

    test('실패는 Left 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 500)));

      expect((await repo.fetchPlayers(year: 2026)).isLeft(), isTrue);
    });
  });

  group('completeOnboarding', () {
    test('Bearer 토큰과 선택값을 POST 한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 200);
        }),
      );

      final result = await repo.completeOnboarding(
        favoriteLeagueName: 'LCK',
        favoriteTeamId: 3,
        favoritePlayerIds: [1, 2],
        jwt: 'tok',
      );

      expect(result.isRight(), isTrue);
      expect(captured!.method, 'POST');
      expect(captured!.url.toString(), ApiConfig.onboardingUrl);
      expect(captured!.headers['Authorization'], 'Bearer tok');
      expect(jsonDecode(captured!.body), {
        'favoriteLeagueName': 'LCK',
        'favoriteTeamId': 3,
        'favoritePlayerIds': [1, 2],
      });
    });

    test('리그 이름이 없으면 키를 빼고 선수는 빈 배열이다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 200);
        }),
      );

      await repo.completeOnboarding(favoriteTeamId: 3, jwt: 'tok');

      expect(jsonDecode(captured!.body), {
        'favoriteTeamId': 3,
        'favoritePlayerIds': <int>[],
      });
    });

    test('401 은 UnauthorizedFailure 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 401)));

      final result = await repo.completeOnboarding(favoriteTeamId: 3, jwt: 'tok');

      expect(result.getLeft().toNullable(), isA<UnauthorizedFailure>());
    });
  });
}
