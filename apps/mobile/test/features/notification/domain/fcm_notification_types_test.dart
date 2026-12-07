import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/notification/domain/fcm_notification_types.dart';

void main() {
  group('FcmNotificationType 상수', () {
    test('백엔드 계약 문자열과 같다', () {
      expect(FcmNotificationType.playerSoloRankStarted, 'PLAYER_SOLO_RANK_STARTED');
      expect(FcmNotificationType.setStart, 'SET_START');
      expect(FcmNotificationType.setEnd, 'SET_END');
      expect(FcmNotificationType.liveEvent, 'LIVE_EVENT');
      expect(FcmNotificationType.communityComment, 'COMMUNITY_COMMENT');
      expect(FcmNotificationType.communityReply, 'COMMUNITY_REPLY');
      expect(FcmNotificationType.communityLike, 'COMMUNITY_LIKE');
    });

    test('라이브 경기 묶음은 세트 시작·종료·라이브 이벤트 셋뿐이다', () {
      expect(FcmNotificationType.liveMatchTypes, {
        'SET_START',
        'SET_END',
        'LIVE_EVENT',
      });
    });
  });

  group('isLiveMatch', () {
    test('라이브 경기 3종은 true 다', () {
      expect(FcmNotificationType.isLiveMatch('SET_START'), isTrue);
      expect(FcmNotificationType.isLiveMatch('SET_END'), isTrue);
      expect(FcmNotificationType.isLiveMatch('LIVE_EVENT'), isTrue);
    });

    test('다른 타입·null·문자열이 아닌 값·대소문자 다른 값은 false 다', () {
      expect(FcmNotificationType.isLiveMatch('COMMUNITY_LIKE'), isFalse);
      expect(FcmNotificationType.isLiveMatch('PLAYER_SOLO_RANK_STARTED'), isFalse);
      expect(FcmNotificationType.isLiveMatch(null), isFalse);
      expect(FcmNotificationType.isLiveMatch(1), isFalse);
      expect(FcmNotificationType.isLiveMatch('set_start'), isFalse);
    });
  });

  group('isCommunity', () {
    test('커뮤니티 3종은 true 다', () {
      expect(FcmNotificationType.isCommunity('COMMUNITY_COMMENT'), isTrue);
      expect(FcmNotificationType.isCommunity('COMMUNITY_REPLY'), isTrue);
      expect(FcmNotificationType.isCommunity('COMMUNITY_LIKE'), isTrue);
    });

    test('라이브·솔랭·null·모르는 값은 false 다', () {
      expect(FcmNotificationType.isCommunity('SET_START'), isFalse);
      expect(FcmNotificationType.isCommunity('PLAYER_SOLO_RANK_STARTED'), isFalse);
      expect(FcmNotificationType.isCommunity(null), isFalse);
      expect(FcmNotificationType.isCommunity('COMMUNITY'), isFalse);
    });
  });
}
