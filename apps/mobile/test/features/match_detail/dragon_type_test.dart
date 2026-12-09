import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/match_detail/domain/dragon_type.dart';
import 'package:warding_assets/warding_assets.dart';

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
      expect(dragonAssetFor(label), '${WardingImages.objectivesDir}/$name-dragon.png');
    });
  });

  test('영문 표기도 대소문자 무시로 받는다', () {
    expect(dragonAssetFor('Cloud'), WardingImages.cloudDragon);
    expect(dragonAssetFor('OCEAN'), WardingImages.oceanDragon);
    expect(dragonAssetFor('Mountain'), WardingImages.mountainDragon);
    expect(dragonAssetFor('Infernal'), WardingImages.infernalDragon);
    expect(dragonAssetFor('HEXTECH'), WardingImages.hextechDragon);
    expect(dragonAssetFor('chemtech'), WardingImages.chemtechDragon);
    expect(dragonAssetFor('Elder'), WardingImages.elderDragon);
  });

  test('한글과 영문이 섞이면 앞선 분기(바람·cloud)가 이긴다', () {
    // 두 분기가 겹치는 입력에서만 `||` 와 대소문자 처리의 차이가 드러난다.
    expect(dragonAssetFor('바람 ocean'), WardingImages.cloudDragon);
    expect(dragonAssetFor('Cloud 바다'), WardingImages.cloudDragon);
  });

  test('앞뒤 공백은 무시한다', () {
    expect(dragonAssetFor('  바다 '), WardingImages.oceanDragon);
  });

  test('모르거나 없으면 기본 아이콘', () {
    expect(dragonAssetFor(null), WardingImages.cloudDragon);
    expect(dragonAssetFor(''), WardingImages.cloudDragon);
    expect(dragonAssetFor('???'), WardingImages.cloudDragon);
  });
}
