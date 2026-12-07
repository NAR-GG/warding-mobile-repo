import 'package:flutter_test/flutter_test.dart';

import 'package:warding/core/util/champion_name_map.dart';

void main() {
  group('championToEn', () {
    test('매핑에 있는 한국어 이름은 영어로 바꾼다', () {
      expect(championToEn('아리'), 'Ahri');
      expect(championToEn('리 신'), 'Lee Sin');
      expect(championToEn('카이사'), "Kai'Sa");
      expect(championToEn('누누와 윌럼프'), 'Nunu & Willump');
    });

    test('매핑에 없으면 입력을 그대로 돌려준다', () {
      expect(championToEn('Ahri'), 'Ahri');
      expect(championToEn(''), '');
      expect(championToEn('없는챔피언'), '없는챔피언');
    });

    test('공백이 다르면 매핑되지 않는다', () {
      expect(championToEn('리신'), '리신');
      expect(championToEn(' 아리'), ' 아리');
    });
  });

  group('championKoToEn', () {
    test('값이 비어 있지 않고 키가 중복 없이 170개 이상이다', () {
      expect(championKoToEn.length, greaterThanOrEqualTo(170));
      expect(championKoToEn.values.every((v) => v.trim().isNotEmpty), isTrue);
    });

    test('영어 이름이 서로 겹치지 않는다', () {
      expect(championKoToEn.values.toSet().length, championKoToEn.length);
    });
  });
}
