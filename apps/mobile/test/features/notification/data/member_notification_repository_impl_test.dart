import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/core/util/api_client.dart' as api;
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/features/notification/data/member_notification_repository_impl.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late MemberNotificationRepositoryImpl repo;

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({
      'jwt': 'test-jwt',
      'refreshToken': 'r',
    });
    AuthService.instance.resetJwtCacheForTesting();
    repo = MemberNotificationRepositoryImpl();
  });

  tearDown(() => api.setApiClientForTesting(null));

  group('fetchNotifications', () {
    test('type·group·page·size 를 쿼리로 보내고 UTF-8 본문을 파싱한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response.bytes(
            utf8.encode(jsonEncode({'unreadCount': 4, 'page': 1, 'totalPages': 3})),
            200,
          );
        }),
      );

      final page = (await repo.fetchNotifications(
        type: 'SET_START',
        group: 'LIVE',
        page: 1,
        size: 5,
      )).getOrElse((f) => fail('$f'));

      expect(
        captured!.url.toString(),
        ApiConfig.notificationsUrl(type: 'SET_START', group: 'LIVE', page: 1, size: 5),
      );
      expect(captured!.url.queryParameters, {
        'page': '1',
        'size': '5',
        'type': 'SET_START',
        'group': 'LIVE',
      });
      expect(captured!.headers['Authorization'], 'Bearer test-jwt');
      expect(page.unreadCount, 4);
      expect(page.hasMore, isTrue);
    });

    test('기본 인자는 page 0, size 20 이다', () async {
      Uri? url;
      api.setApiClientForTesting(
        MockClient((req) async {
          url = req.url;
          return http.Response('{}', 200);
        }),
      );

      await repo.fetchNotifications();

      expect(url!.queryParameters, {'page': '0', 'size': '20'});
    });

    test('500 은 ServerFailure 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 500)));

      final failure = (await repo.fetchNotifications()).getLeft().toNullable();

      expect((failure! as ServerFailure).statusCode, 500);
    });

    test('토큰이 없으면 Left 로 끝나고 요청은 나가지 않는다', () async {
      FlutterSecureStorage.setMockInitialValues({});
      AuthService.instance.resetJwtCacheForTesting();
      var calls = 0;
      api.setApiClientForTesting(
        MockClient((_) async {
          calls++;
          return http.Response('{}', 200);
        }),
      );

      final result = await repo.fetchNotifications();

      expect(result.isLeft(), isTrue);
      expect(calls, 0);
    });
  });

  group('읽음·삭제', () {
    test('markAllRead 는 group 이 있으면 쿼리에 싣고 POST 한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 204);
        }),
      );

      final result = await repo.markAllRead(group: 'LIVE');

      expect(result.isRight(), isTrue);
      expect(captured!.method, 'POST');
      expect(captured!.url.toString(), ApiConfig.notificationsReadAllUrl(group: 'LIVE'));
      expect(captured!.url.queryParameters, {'group': 'LIVE'});
    });

    test('markAllRead 는 group 이 없으면 쿼리가 없다', () async {
      Uri? url;
      api.setApiClientForTesting(
        MockClient((req) async {
          url = req.url;
          return http.Response('', 204);
        }),
      );

      await repo.markAllRead();

      expect(url!.hasQuery, isFalse);
    });

    test('markRead 는 id 주소로 POST 한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 204);
        }),
      );

      await repo.markRead(77);

      expect(captured!.method, 'POST');
      expect(captured!.url.toString(), ApiConfig.notificationReadUrl(77));
    });

    test('markRead 실패는 Left 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 404)));

      final failure = (await repo.markRead(1)).getLeft().toNullable();

      expect((failure! as ServerFailure).statusCode, 404);
    });

    test('delete 는 id 주소로 DELETE 한다', () async {
      http.Request? captured;
      api.setApiClientForTesting(
        MockClient((req) async {
          captured = req;
          return http.Response('', 204);
        }),
      );

      final result = await repo.delete(9);

      expect(result.isRight(), isTrue);
      expect(captured!.method, 'DELETE');
      expect(captured!.url.toString(), ApiConfig.notificationDeleteUrl(9));
    });

    test('deleteAll 은 본문 숫자를 삭제 건수로 돌려준다', () async {
      api.setApiClientForTesting(
        MockClient((req) async {
          expect(req.method, 'DELETE');
          expect(req.url.toString(), ApiConfig.notificationsDeleteAllUrl);
          return http.Response(' 12\n', 200);
        }),
      );

      expect((await repo.deleteAll()).getOrElse((f) => fail('$f')), 12);
    });

    test('deleteAll 본문이 숫자가 아니면 0 이다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 204)));

      expect((await repo.deleteAll()).getOrElse((f) => fail('$f')), 0);
    });

    test('deleteAll 실패는 Left 다', () async {
      api.setApiClientForTesting(MockClient((_) async => http.Response('', 500)));

      expect((await repo.deleteAll()).isLeft(), isTrue);
    });
  });
}
