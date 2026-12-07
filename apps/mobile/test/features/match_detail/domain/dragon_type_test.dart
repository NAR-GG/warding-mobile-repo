import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/match_detail/domain/dragon_type.dart';

void main() {
  const cases = {
    '바람': 'cloud',
    '바다': 'ocean',
    '대지': 'mountain',
    '산': 'mountain',
    '화염': 'infernal',
    '불': 'infernal',
    '마법공학': 'hextech',
    '화학공학': 'chemtech',
    '장로': 'elder',
  };

  cases.forEach((label, name) {
    test('$label → $name-dragon', () {
      expect(dragonAssetFor(label), 'assets/images/$name-dragon.png');
    });
  });

  test('영문 표기도 대소문자 무시로 받는다', () {
    expect(dragonAssetFor('Cloud'), 'assets/images/cloud-dragon.png');
    expect(dragonAssetFor('OCEAN'), 'assets/images/ocean-dragon.png');
    expect(dragonAssetFor('Mountain'), 'assets/images/mountain-dragon.png');
    expect(dragonAssetFor('Infernal'), 'assets/images/infernal-dragon.png');
    expect(dragonAssetFor('HEXTECH'), 'assets/images/hextech-dragon.png');
    expect(dragonAssetFor('chemtech'), 'assets/images/chemtech-dragon.png');
    expect(dragonAssetFor('Elder'), 'assets/images/elder-dragon.png');
  });

  test('한글과 영문이 섞이면 앞선 분기(바람·cloud)가 이긴다', () {
    // 두 분기가 겹치는 입력에서만 `||` 와 대소문자 처리의 차이가 드러난다.
    expect(dragonAssetFor('바람 ocean'), 'assets/images/cloud-dragon.png');
    expect(dragonAssetFor('Cloud 바다'), 'assets/images/cloud-dragon.png');
  });

  test('앞뒤 공백은 무시한다', () {
    expect(dragonAssetFor('  바다 '), 'assets/images/ocean-dragon.png');
  });

  test('모르거나 없으면 기본 아이콘', () {
    expect(dragonAssetFor(null), 'assets/images/cloud-dragon.png');
    expect(dragonAssetFor(''), 'assets/images/cloud-dragon.png');
    expect(dragonAssetFor('???'), 'assets/images/cloud-dragon.png');
  });
}
