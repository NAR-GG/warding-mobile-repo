import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/match_detail/domain/gold_format.dart';

void main() {
  test('1000 미만은 정수 그대로', () {
    expect(formatGold(0), '0');
    expect(formatGold(999), '999');
  });

  test('1000 이상은 소수점 한 자리 k', () {
    expect(formatGold(1000), '1.0k');
    expect(formatGold(78600), '78.6k');
    expect(formatGold(1049), '1.0k');
    expect(formatGold(1050), '1.1k'); // 반올림
    expect(formatGold(123456), '123.5k');
  });
}
