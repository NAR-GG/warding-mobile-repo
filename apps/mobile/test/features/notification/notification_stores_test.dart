import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_secure_storage/test/test_flutter_secure_storage_platform.dart';
import 'package:flutter_secure_storage_platform_interface/flutter_secure_storage_platform_interface.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/notification/data/live_match_notification_store.dart';
import 'package:warding/features/notification/data/solo_rank_notification_store.dart';
import 'package:warding/features/notification/domain/live_match_notification.dart';
import 'package:warding/features/notification/domain/solo_rank_notification.dart';

const _storage = FlutterSecureStorage();

SoloRankNotification _solo(String player, String game) => SoloRankNotification(
  playerId: player,
  playerName: 'n',
  championName: 'c',
  queueType: 'q',
  gameId: game,
  receivedAt: DateTime.utc(2026),
);

LiveMatchNotification _live(String match, {String? set, String type = 'SET_START'}) =>
    LiveMatchNotification(
      type: type,
      matchId: match,
      title: 't',
      body: 'b',
      setNumber: set,
      receivedAt: DateTime.utc(2026),
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  group('SoloRankNotificationStore', () {
    final store = SoloRankNotificationStore.instance;

    test('비어 있으면 빈 목록이다', () async {
      expect(await store.loadAll(), isEmpty);
    });

    test('add 는 최신 알림을 맨 앞에 넣는다', () async {
      await store.add(_solo('1', 'a'));
      await store.add(_solo('2', 'b'));

      final all = await store.loadAll();

      expect(all.map((n) => n.dedupeKey), ['2:b', '1:a']);
    });

    test('같은 playerId:gameId 는 중복 저장하지 않는다', () async {
      await store.add(_solo('1', 'a'));
      await store.add(_solo('1', 'a'));
      await store.add(_solo('1', 'b'));

      expect((await store.loadAll()).length, 2);
    });

    test('50건을 넘으면 오래된 것부터 잘라낸다', () async {
      for (var i = 0; i < 52; i++) {
        await store.add(_solo('p', 'g$i'));
      }

      final all = await store.loadAll();

      expect(all.length, 50);
      expect(all.first.gameId, 'g51');
      expect(all.last.gameId, 'g2');
    });

    test('깨진 JSON 은 빈 목록으로 본다', () async {
      FlutterSecureStorage.setMockInitialValues({
        'solo_rank_notifications': '{not json',
      });

      expect(await store.loadAll(), isEmpty);
    });

    test('addFromFcmData 는 솔랭 시작 타입만 저장한다', () async {
      await store.addFromFcmData({'type': 'SET_START', 'playerId': '1', 'gameId': 'x'});
      expect(await store.loadAll(), isEmpty);

      await store.addFromFcmData({
        'type': 'PLAYER_SOLO_RANK_STARTED',
        'playerId': '7',
        'gameId': 'g',
        'playerName': 'Faker',
        'championName': 'Ahri',
        'queueType': 'RANKED_SOLO_5x5',
      });

      final all = await store.loadAll();
      expect(all.single.playerId, '7');
      expect(all.single.playerName, 'Faker');
      expect(all.single.championName, 'Ahri');
      expect(all.single.queueType, 'RANKED_SOLO_5x5');
    });

    test('저장 형식은 JSON 배열이다', () async {
      await store.add(_solo('1', 'a'));

      final raw = await _storage.read(key: 'solo_rank_notifications');

      expect((jsonDecode(raw!) as List).single['gameId'], 'a');
    });
  });

  group('LiveMatchNotificationStore', () {
    final store = LiveMatchNotificationStore.instance;

    test('비어 있으면 빈 목록이다', () async {
      expect(await store.loadAll(), isEmpty);
    });

    test('add 는 맨 앞에 넣고 matchId:setNumber:type 으로 중복을 거른다', () async {
      await store.add(_live('m1', set: '1'));
      await store.add(_live('m1', set: '1'));
      await store.add(_live('m1', set: '2'));
      await store.add(_live('m1', set: '1', type: 'SET_END'));
      await store.add(_live('m1'));

      final all = await store.loadAll();

      expect(all.map((n) => n.dedupeKey), [
        'm1:-:SET_START',
        'm1:1:SET_END',
        'm1:2:SET_START',
        'm1:1:SET_START',
      ]);
    });

    test('50건을 넘으면 오래된 것부터 잘라낸다', () async {
      for (var i = 0; i < 51; i++) {
        await store.add(_live('m$i'));
      }

      final all = await store.loadAll();

      expect(all.length, 50);
      expect(all.first.matchId, 'm50');
      expect(all.last.matchId, 'm1');
    });

    test('깨진 JSON 은 빈 목록으로 본다', () async {
      FlutterSecureStorage.setMockInitialValues({
        'live_match_notifications': 'oops',
      });

      expect(await store.loadAll(), isEmpty);
    });

    test('addFromFcmData 는 라이브 경기 타입만 저장하고 title·body 인자를 우선한다', () async {
      await store.addFromFcmData({'type': 'COMMUNITY_LIKE', 'matchId': 'm1'});
      expect(await store.loadAll(), isEmpty);

      await store.addFromFcmData(
        {
          'type': 'LIVE_EVENT',
          'matchId': 'm9',
          'setNumber': '3',
          'title': 'data-title',
          'body': 'data-body',
        },
        title: 'arg-title',
        body: 'arg-body',
      );

      final n = (await store.loadAll()).single;
      expect(n.type, 'LIVE_EVENT');
      expect(n.matchId, 'm9');
      expect(n.setNumber, '3');
      expect(n.title, 'arg-title');
      expect(n.body, 'arg-body');
    });

    test('인자가 없으면 data 의 title·body 를 쓴다', () async {
      await store.addFromFcmData({
        'type': 'SET_END',
        'matchId': 'm2',
        'title': 'data-title',
        'body': 'data-body',
      });

      final n = (await store.loadAll()).single;
      expect(n.title, 'data-title');
      expect(n.body, 'data-body');
    });
  });

  group('Keychain 실패 — 푸시 수신 처리를 죽이지 않는다', () {
    late _FailingStoragePlatform platform;

    setUp(() {
      platform = _FailingStoragePlatform({
        'live_match_notifications': jsonEncode([_live('m1').toJson()]),
        'solo_rank_notifications': jsonEncode([_solo('1', 'a').toJson()]),
      });
      FlutterSecureStoragePlatform.instance = platform;
    });

    test('LiveMatchNotificationStore: 읽기 실패는 빈 목록이다', () async {
      platform.failRead = true;

      expect(await LiveMatchNotificationStore.instance.loadAll(), isEmpty);
    });

    test('LiveMatchNotificationStore: 쓰기 실패는 예외를 밖으로 던지지 않는다', () async {
      platform.failWrite = true;

      await expectLater(
        LiveMatchNotificationStore.instance.add(_live('m2')),
        completes,
      );
      expect(
        (jsonDecode(platform.data['live_match_notifications']!) as List).length,
        1,
      );
    });

    test('SoloRankNotificationStore 와 같은 결과다 — 읽기·쓰기 실패를 삼킨다', () async {
      platform.failRead = true;
      expect(await SoloRankNotificationStore.instance.loadAll(), isEmpty);

      platform.failWrite = true;
      await expectLater(
        SoloRankNotificationStore.instance.add(_solo('2', 'b')),
        completes,
      );
    });
  });
}

class _FailingStoragePlatform extends TestFlutterSecureStoragePlatform {
  _FailingStoragePlatform(super.data);

  bool failRead = false;
  bool failWrite = false;

  PlatformException get _error => PlatformException(
    code: '-25308',
    message: 'User interaction is not allowed.',
  );

  @override
  Future<String?> read({
    required String key,
    required Map<String, String> options,
  }) async {
    if (failRead) throw _error;
    return super.read(key: key, options: options);
  }

  @override
  Future<void> write({
    required String key,
    required String value,
    required Map<String, String> options,
  }) async {
    if (failWrite) throw _error;
    return super.write(key: key, value: value, options: options);
  }
}
