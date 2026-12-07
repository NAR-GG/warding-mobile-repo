import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/subscription/domain/player_subscription.dart';
import 'package:warding/features/subscription/domain/team_notification_subscription.dart';

void main() {
  group('TeamNotificationSubscription.fromJson', () {
    test('모든 필드를 JSON 값으로 채운다', () {
      final t = TeamNotificationSubscription.fromJson({
        'teamId': 7,
        'teamCode': 'T1',
        'teamName': 'T1 Esports',
        'teamImageUrl': 'https://img/t1.png',
        'favoriteTeam': true,
        'subscribed': true,
        'setStartEnabled': true,
        'setEndEnabled': true,
        'liveEventEnabled': true,
        'killEnabled': false,
        'baronEnabled': false,
        'dragonEnabled': false,
        'towerEnabled': false,
        'inhibitorEnabled': false,
      });

      expect(t.teamId, 7);
      expect(t.teamCode, 'T1');
      expect(t.teamName, 'T1 Esports');
      expect(t.teamImageUrl, 'https://img/t1.png');
      expect(t.favoriteTeam, isTrue);
      expect(t.subscribed, isTrue);
      expect(t.setStartEnabled, isTrue);
      expect(t.setEndEnabled, isTrue);
      expect(t.liveEventEnabled, isTrue);
      expect(t.killEnabled, isFalse);
      expect(t.baronEnabled, isFalse);
      expect(t.dragonEnabled, isFalse);
      expect(t.towerEnabled, isFalse);
      expect(t.inhibitorEnabled, isFalse);
    });

    test('빈 JSON 이면 세트·라이브는 꺼짐, 오브젝트 5종은 켜짐이 기본이다', () {
      final t = TeamNotificationSubscription.fromJson({});

      expect(t.teamId, 0);
      expect(t.teamCode, '');
      expect(t.teamName, '');
      expect(t.teamImageUrl, '');
      expect(t.favoriteTeam, isFalse);
      expect(t.subscribed, isFalse);
      expect(t.setStartEnabled, isFalse);
      expect(t.setEndEnabled, isFalse);
      expect(t.liveEventEnabled, isFalse);
      expect(t.killEnabled, isTrue);
      expect(t.baronEnabled, isTrue);
      expect(t.dragonEnabled, isTrue);
      expect(t.towerEnabled, isTrue);
      expect(t.inhibitorEnabled, isTrue);
    });

    test('null 값도 기본값으로 처리한다', () {
      final t = TeamNotificationSubscription.fromJson({
        'teamId': null,
        'killEnabled': null,
        'setStartEnabled': null,
      });

      expect(t.teamId, 0);
      expect(t.killEnabled, isTrue);
      expect(t.setStartEnabled, isFalse);
    });
  });

  group('TeamNotificationSubscription.copyWith', () {
    final base = TeamNotificationSubscription.fromJson({
      'teamId': 3,
      'teamCode': 'GEN',
      'teamName': 'Gen.G',
      'teamImageUrl': 'u',
      'favoriteTeam': true,
    });

    test('인자를 주지 않으면 같은 값의 복사본이다', () {
      final c = base.copyWith();

      expect(identical(c, base), isFalse);
      expect(c.teamId, 3);
      expect(c.subscribed, base.subscribed);
      expect(c.killEnabled, base.killEnabled);
    });

    test('지정한 필드 하나만 바꾸고 나머지는 그대로 둔다', () {
      expect(base.copyWith(subscribed: true).subscribed, isTrue);
      expect(base.copyWith(setStartEnabled: true).setStartEnabled, isTrue);
      expect(base.copyWith(setEndEnabled: true).setEndEnabled, isTrue);
      expect(base.copyWith(liveEventEnabled: true).liveEventEnabled, isTrue);
      expect(base.copyWith(killEnabled: false).killEnabled, isFalse);
      expect(base.copyWith(baronEnabled: false).baronEnabled, isFalse);
      expect(base.copyWith(dragonEnabled: false).dragonEnabled, isFalse);
      expect(base.copyWith(towerEnabled: false).towerEnabled, isFalse);
      expect(base.copyWith(inhibitorEnabled: false).inhibitorEnabled, isFalse);

      final c = base.copyWith(killEnabled: false);
      expect(c.baronEnabled, isTrue);
      expect(c.setStartEnabled, isFalse);
      expect(c.teamCode, 'GEN');
      expect(c.teamName, 'Gen.G');
      expect(c.teamImageUrl, 'u');
      expect(c.favoriteTeam, isTrue);
    });
  });

  group('PlayerSubscription', () {
    test('fromJson 은 값을 채우고 알림은 기본 켜짐이다', () {
      final p = PlayerSubscription.fromJson({
        'playerId': 9,
        'playerName': 'Faker',
        'playerImageUrl': 'img',
        'role': 'MID',
        'teamId': 1,
        'teamCode': 'T1',
        'teamName': 'T1 Esports',
        'teamImageUrl': 'timg',
        'subscribed': true,
        'startEnabled': false,
        'endEnabled': false,
      });
      final d = PlayerSubscription.fromJson({});

      expect(p.playerId, 9);
      expect(p.playerName, 'Faker');
      expect(p.playerImageUrl, 'img');
      expect(p.role, 'MID');
      expect(p.teamId, 1);
      expect(p.teamCode, 'T1');
      expect(p.teamName, 'T1 Esports');
      expect(p.teamImageUrl, 'timg');
      expect(p.subscribed, isTrue);
      expect(p.startEnabled, isFalse);
      expect(p.endEnabled, isFalse);
      expect(d.playerId, 0);
      expect(d.playerName, '');
      expect(d.subscribed, isFalse);
      expect(d.startEnabled, isTrue);
      expect(d.endEnabled, isTrue);
    });

    test('copyWith 는 지정한 필드만 바꾼다', () {
      final p = PlayerSubscription.fromJson({
        'playerId': 2,
        'playerName': 'Chovy',
        'role': 'MID',
      });

      final a = p.copyWith(startEnabled: false);
      final b = p.copyWith(endEnabled: false);
      final c = p.copyWith(subscribed: true);

      expect(a.startEnabled, isFalse);
      expect(a.endEnabled, isTrue);
      expect(b.startEnabled, isTrue);
      expect(b.endEnabled, isFalse);
      expect(c.subscribed, isTrue);
      expect(c.playerName, 'Chovy');
      expect(c.playerId, 2);
      expect(c.role, 'MID');
    });
  });

  group('PlayerPage', () {
    test('fromJson 은 content 를 PlayerSubscription 으로 바꾼다', () {
      final page = PlayerPage.fromJson({
        'content': [
          {'playerId': 1, 'playerName': 'A'},
          {'playerId': 2, 'playerName': 'B'},
        ],
        'page': 1,
        'size': 2,
        'totalElements': 7,
        'totalPages': 4,
      });

      expect(page.content.map((p) => p.playerName), ['A', 'B']);
      expect(page.page, 1);
      expect(page.size, 2);
      expect(page.totalElements, 7);
      expect(page.totalPages, 4);
    });

    test('빈 JSON 은 모두 0·빈 목록이다', () {
      final page = PlayerPage.fromJson({});

      expect(page.content, isEmpty);
      expect(page.page, 0);
      expect(page.size, 0);
      expect(page.totalElements, 0);
      expect(page.totalPages, 0);
    });

    test('hasMore 는 page+1 이 totalPages 보다 작을 때만 true 다', () {
      PlayerPage of(int page, int total) => PlayerPage(
        content: const [],
        page: page,
        size: 10,
        totalElements: 0,
        totalPages: total,
      );

      expect(of(0, 2).hasMore, isTrue);
      expect(of(1, 2).hasMore, isFalse);
      expect(of(2, 2).hasMore, isFalse);
      expect(of(0, 0).hasMore, isFalse);
      expect(of(0, 1).hasMore, isFalse);
    });
  });
}
