import 'package:flutter_test/flutter_test.dart';

import 'package:warding/core/util/lane_asset.dart';

void main() {
  group('laneAssetPath', () {
    test('탑 표기를 top.svg 로 바꾼다', () {
      expect(laneAssetPath('탑'), 'assets/images/top.svg');
      expect(laneAssetPath('top'), 'assets/images/top.svg');
    });

    test('정글 표기를 jug.svg 로 바꾼다', () {
      for (final key in ['정글', 'jungle', 'jug', 'jng']) {
        expect(laneAssetPath(key), 'assets/images/jug.svg', reason: key);
      }
    });

    test('미드 표기를 mid.svg 로 바꾼다', () {
      for (final key in ['미드', 'mid', 'middle']) {
        expect(laneAssetPath(key), 'assets/images/mid.svg', reason: key);
      }
    });

    test('원딜·바텀 표기를 bot.svg 로 바꾼다', () {
      for (final key in ['원딜', '바텀', 'bot', 'bottom', 'adc', 'ad']) {
        expect(laneAssetPath(key), 'assets/images/bot.svg', reason: key);
      }
    });

    test('서폿·서포터 표기를 sup.svg 로 바꾼다', () {
      for (final key in ['서폿', '서포터', 'sup', 'support', 'supporter']) {
        expect(laneAssetPath(key), 'assets/images/sup.svg', reason: key);
      }
    });

    test('대소문자와 앞뒤 공백을 무시한다', () {
      expect(laneAssetPath('  TOP '), 'assets/images/top.svg');
      expect(laneAssetPath('ADC'), 'assets/images/bot.svg');
      expect(laneAssetPath('\tSupport\n'), 'assets/images/sup.svg');
    });

    test('모르는 표기와 빈 문자열은 null 이다', () {
      expect(laneAssetPath(''), isNull);
      expect(laneAssetPath('   '), isNull);
      expect(laneAssetPath('flex'), isNull);
      expect(laneAssetPath('to p'), isNull);
    });
  });
}
