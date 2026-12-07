import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/notification/domain/live_match_notification.dart';
import 'package:warding/features/notification/domain/solo_rank_notification.dart';

void main() {
  // appStrings(대체 문구)가 GlobalKey 를 거치므로 바인딩이 필요하다.
  TestWidgetsFlutterBinding.ensureInitialized();
  final at = DateTime.utc(2026, 12, 7, 3);

  group('SoloRankNotification', () {
    test('FCM data 를 그대로 옮긴다', () {
      final n = SoloRankNotification.fromFcmData({
        'playerId': 12,
        'playerName': 'Faker',
        'championName': '아리',
        'queueType': 'RANKED_SOLO',
        'gameId': 'KR_1',
        'opggUrl': 'https://op.gg/x',
        'championImageUrl': 'https://img/ahri.png',
      }, receivedAt: at);
      expect(n.playerId, '12'); // 숫자로 와도 문자열로 받는다
      expect(n.playerName, 'Faker');
      expect(n.championName, '아리');
      expect(n.queueType, 'RANKED_SOLO');
      expect(n.gameId, 'KR_1');
      expect(n.opggUrl, 'https://op.gg/x');
      expect(n.championImageUrl, 'https://img/ahri.png');
      expect(n.receivedAt, at);
    });

    test('이름·챔피언·큐가 비면 대체 문구를, 선택 URL 이 비면 null 을 쓴다', () {
      final n = SoloRankNotification.fromFcmData({
        'playerId': '1',
        'gameId': 'g',
        'opggUrl': '',
      }, receivedAt: at);
      expect(n.playerName, isNotEmpty);
      expect(n.championName, isNotEmpty);
      expect(n.queueType, isNotEmpty);
      expect(n.opggUrl, isNull);
      expect(n.championImageUrl, isNull);
    });

    test('dedupeKey 는 선수와 게임으로 정해진다', () {
      final a = SoloRankNotification.fromFcmData({'playerId': '1', 'gameId': 'g1'}, receivedAt: at);
      final b = SoloRankNotification.fromFcmData({'playerId': '1', 'gameId': 'g2'}, receivedAt: at);
      final c = SoloRankNotification.fromFcmData({'playerId': '2', 'gameId': 'g1'}, receivedAt: at);
      expect(a.dedupeKey, '1:g1');
      expect({a.dedupeKey, b.dedupeKey, c.dedupeKey}, hasLength(3));
    });

    test('toJson → fromJson 왕복이 값을 보존한다', () {
      final n = SoloRankNotification.fromFcmData({
        'playerId': '5',
        'playerName': 'Chovy',
        'championName': '아지르',
        'queueType': 'RANKED_SOLO',
        'gameId': 'g5',
        'opggUrl': 'https://op.gg/c',
      }, receivedAt: at);
      final back = SoloRankNotification.fromJson(n.toJson());
      expect(back.playerId, n.playerId);
      expect(back.playerName, n.playerName);
      expect(back.championName, n.championName);
      expect(back.queueType, n.queueType);
      expect(back.gameId, n.gameId);
      expect(back.opggUrl, n.opggUrl);
      expect(back.championImageUrl, isNull);
      expect(back.receivedAt, at);
    });

    test('fromJson 은 빈 이름·큐에 대체 문구를 쓰고 깨진 시각은 지금으로 둔다', () {
      final before = DateTime.now().subtract(const Duration(seconds: 5));
      final n = SoloRankNotification.fromJson({
        'playerId': 3,
        'playerName': '',
        'queueType': '',
        'receivedAt': 'garbage',
      });
      expect(n.playerId, '3');
      expect(n.playerName, isNotEmpty);
      expect(n.queueType, isNotEmpty);
      // 시계를 두 번 읽는 사이 조정돼도 흔들리지 않게 5초 여유를 둔 범위로 확인한다.
      expect(n.receivedAt.isBefore(before), isFalse);
      expect(n.receivedAt.isAfter(DateTime.now().add(const Duration(seconds: 5))), isFalse);
    });
  });

  group('LiveMatchNotification', () {
    test('data 의 제목·본문보다 notification 페이로드 값을 먼저 쓴다', () {
      final n = LiveMatchNotification.fromFcmData(
        {'type': 'SET_START', 'matchId': 'm1', 'setNumber': '2', 'title': 'D', 'body': 'DB'},
        title: 'N',
        body: 'NB',
        receivedAt: at,
      );
      expect(n.type, 'SET_START');
      expect(n.matchId, 'm1');
      expect(n.setNumber, '2');
      expect(n.title, 'N');
      expect(n.body, 'NB');
    });

    test('notification 값이 없으면 data 의 제목·본문을 쓴다', () {
      final n = LiveMatchNotification.fromFcmData(
        {'type': 'SET_END', 'matchId': 'm1', 'title': 'D', 'body': 'DB'},
        receivedAt: at,
      );
      expect(n.title, 'D');
      expect(n.body, 'DB');
      expect(n.setNumber, isNull);
    });

    test('둘 다 없으면 제목은 대체 문구, 본문은 빈 문자열', () {
      final n = LiveMatchNotification.fromFcmData({'type': 'LIVE_EVENT', 'matchId': 'm1'}, receivedAt: at);
      expect(n.title, isNotEmpty);
      expect(n.body, '');
    });

    test('dedupeKey 는 경기·세트·타입이고 세트가 없으면 -', () {
      final a = LiveMatchNotification.fromFcmData({'type': 'SET_START', 'matchId': 'm', 'setNumber': '1'}, receivedAt: at);
      final b = LiveMatchNotification.fromFcmData({'type': 'LIVE_EVENT', 'matchId': 'm'}, receivedAt: at);
      expect(a.dedupeKey, 'm:1:SET_START');
      expect(b.dedupeKey, 'm:-:LIVE_EVENT');
    });

    test('toJson → fromJson 왕복이 값을 보존한다', () {
      final n = LiveMatchNotification.fromFcmData(
        {'type': 'SET_END', 'matchId': 'm9', 'setNumber': '3'},
        title: '세트 종료',
        body: '본문',
        receivedAt: at,
      );
      final back = LiveMatchNotification.fromJson(n.toJson());
      expect(back.type, 'SET_END');
      expect(back.matchId, 'm9');
      expect(back.setNumber, '3');
      expect(back.title, '세트 종료');
      expect(back.body, '본문');
      expect(back.receivedAt, at);
    });

    test('fromJson 은 빈 제목에 대체 문구를 쓴다', () {
      final n = LiveMatchNotification.fromJson({'type': 't', 'matchId': 'm', 'title': '', 'receivedAt': at.toIso8601String()});
      expect(n.title, isNotEmpty);
      expect(n.body, '');
      expect(n.setNumber, isNull);
    });
  });
}
