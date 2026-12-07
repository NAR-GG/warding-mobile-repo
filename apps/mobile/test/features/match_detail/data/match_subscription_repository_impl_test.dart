import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/core/util/api_client.dart' as api;
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/features/match_detail/data/repositories/match_subscription_repository_impl.dart';

http.Response _json(Object body, [int status = 200]) => http.Response(
  jsonEncode(body),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late MatchSubscriptionRepositoryImpl repo;

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({
      'jwt': 'test-jwt',
      'refreshToken': 'r',
    });
    AuthService.instance.resetJwtCacheForTesting();
    repo = MatchSubscriptionRepositoryImpl();
  });

  tearDown(() => api.setApiClientForTesting(null));

  group('subscribedMatchIds', () {
    test('Bearer 토큰으로 GET 하고 문자열 집합으로 돌려준다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return _json(['m1', 'm2', 3]);
        }),
      );

      final ids = (await repo.subscribedMatchIds()).getOrElse((f) => fail('$f'));

      expect(ids, {'m1', 'm2', '3'});
      expect(captured!.method, 'GET');
      expect(captured!.url.toString(), ApiConfig.matchSubscriptionsUrl);
      expect(captured!.headers['Authorization'], 'Bearer test-jwt');
    });

    test('두 번째 호출은 캐시를 쓰고 forceRefresh 는 다시 받는다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((req) async {
          calls++;
          return _json(['m$calls']);
        }),
      );

      await repo.subscribedMatchIds();
      final cached = await repo.subscribedMatchIds();
      final fresh = await repo.subscribedMatchIds(forceRefresh: true);

      expect(calls, 2);
      expect(cached.getOrElse((f) => fail('$f')), {'m1'});
      expect(fresh.getOrElse((f) => fail('$f')), {'m2'});
    });

    test('동시에 부르면 요청 하나로 합친다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((req) async {
          calls++;
          return _json(['m1']);
        }),
      );

      final results = await Future.wait([
        repo.subscribedMatchIds(),
        repo.subscribedMatchIds(),
      ]);

      expect(calls, 1);
      expect(results.every((r) => r.isRight()), isTrue);
    });

    test('500 은 ServerFailure 이고 캐시하지 않아 다음에 다시 받는다', () async {
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((req) async {
          calls++;
          return calls == 1 ? http.Response('', 500) : _json(['m1']);
        }),
      );

      final first = await repo.subscribedMatchIds();
      final second = await repo.subscribedMatchIds();

      final failure = first.getLeft().toNullable();
      expect(failure, isA<ServerFailure>());
      expect((failure! as ServerFailure).statusCode, 500);
      expect(second.getOrElse((f) => fail('$f')), {'m1'});
    });

    test('본문이 배열이 아니면 ParseFailure 다', () async {
      api.setApiClientForTesting(MockClient((_) async => _json({'a': 1})));

      final failure = (await repo.subscribedMatchIds()).getLeft().toNullable();

      expect(failure, isA<ParseFailure>());
    });
  });

  group('subscribeMatch', () {
    test('기본값은 알림 8종 모두 켜서 POST 하고 캐시에 추가한다', () async {
      http.Request? captured;
      var listCalls = 0;
      api.setApiClientForTesting(
        MockClient((req) async {
          if (req.method == 'POST') {
            captured = req;
            return http.Response('', 201);
          }
          listCalls++;
          return _json(['m0']);
        }),
      );
      await repo.subscribedMatchIds();

      final result = await repo.subscribeMatch('m1');
      final ids = (await repo.subscribedMatchIds()).getOrElse((f) => fail('$f'));

      expect(result.isRight(), isTrue);
      expect(captured!.url.toString(), ApiConfig.matchSubscriptionsUrl);
      expect(jsonDecode(captured!.body), {
        'matchId': 'm1',
        'setStartEnabled': true,
        'setEndEnabled': true,
        'liveEventEnabled': true,
        'killEnabled': true,
        'baronEnabled': true,
        'dragonEnabled': true,
        'towerEnabled': true,
        'inhibitorEnabled': true,
      });
      expect(ids, {'m0', 'm1'});
      expect(listCalls, 1);
    });

    test('넘긴 플래그를 본문에 그대로 싣는다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 200);
        }),
      );

      await repo.subscribeMatch('m1', killEnabled: false, setEndEnabled: false);

      final body = jsonDecode(captured!.body) as Map<String, dynamic>;
      expect(body['killEnabled'], isFalse);
      expect(body['setEndEnabled'], isFalse);
      expect(body['setStartEnabled'], isTrue);
    });

    test('실패하면 Left 이고 캐시를 바꾸지 않는다', () async {
      var listCalls = 0;
      api.setApiClientForTesting(
        MockClient((req) async {
          if (req.method == 'POST') return http.Response('', 409);
          listCalls++;
          return _json(['m0']);
        }),
      );
      await repo.subscribedMatchIds();

      final result = await repo.subscribeMatch('m1');
      final ids = (await repo.subscribedMatchIds()).getOrElse((f) => fail('$f'));

      expect((result.getLeft().toNullable()! as ServerFailure).statusCode, 409);
      expect(ids, {'m0'});
      expect(listCalls, 1);
    });
  });

  group('matchSubscriptionStatus', () {
    test('경기별 주소로 GET 해 상태를 파싱한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return _json({'matchId': 'm1', 'subscribed': true, 'killEnabled': false});
        }),
      );

      final status = (await repo.matchSubscriptionStatus('m1')).getOrElse(
        (f) => fail('$f'),
      );

      expect(captured!.url.toString(), ApiConfig.matchSubscriptionUrl('m1'));
      expect(status.matchId, 'm1');
      expect(status.subscribed, isTrue);
      expect(status.killEnabled, isFalse);
      expect(status.baronEnabled, isTrue);
    });

    test('404 는 ServerFailure(404) 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 404)));

      final failure = (await repo.matchSubscriptionStatus('m1')).getLeft().toNullable();

      expect((failure! as ServerFailure).statusCode, 404);
    });
  });

  group('updateMatchAlarms', () {
    test('null 이 아닌 필드만 PUT 본문에 싣는다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 204);
        }),
      );

      final result = await repo.updateMatchAlarms(
        'm1',
        killEnabled: false,
        setStartEnabled: true,
      );

      expect(result.isRight(), isTrue);
      expect(captured!.method, 'PUT');
      expect(captured!.url.toString(), ApiConfig.matchSubscriptionUrl('m1'));
      expect(jsonDecode(captured!.body), {
        'setStartEnabled': true,
        'killEnabled': false,
      });
    });

    test('인자가 없으면 빈 객체를 보낸다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 204);
        }),
      );

      await repo.updateMatchAlarms('m1');

      expect(jsonDecode(captured!.body), isEmpty);
    });

    test('500 은 Left 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 500)));

      final result = await repo.updateMatchAlarms('m1', killEnabled: true);

      expect(result.isLeft(), isTrue);
    });
  });

  group('unsubscribeMatch', () {
    test('DELETE 후 캐시에서 해당 경기를 뺀다', () async {
      var listCalls = 0;
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          if (req.method == 'DELETE') {
            captured = req;
            return http.Response('', 204);
          }
          listCalls++;
          return _json(['m1', 'm2']);
        }),
      );
      await repo.subscribedMatchIds();

      final result = await repo.unsubscribeMatch('m1');
      final ids = (await repo.subscribedMatchIds()).getOrElse((f) => fail('$f'));

      expect(result.isRight(), isTrue);
      expect(captured!.url.toString(), ApiConfig.matchSubscriptionUrl('m1'));
      expect(ids, {'m2'});
      expect(listCalls, 1);
    });

    test('실패하면 캐시를 유지한다', () async {
      api.setApiClientForTesting(
        MockClient((req) async {
          if (req.method == 'DELETE') return http.Response('', 500);
          return _json(['m1']);
        }),
      );
      await repo.subscribedMatchIds();

      final result = await repo.unsubscribeMatch('m1');
      final ids = (await repo.subscribedMatchIds()).getOrElse((f) => fail('$f'));

      expect(result.isLeft(), isTrue);
      expect(ids, {'m1'});
    });
  });
}
