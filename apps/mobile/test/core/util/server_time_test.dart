import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/util/server_time.dart';

void main() {
  group('parseServerTime', () {
    test('오프셋이 없으면 KST 로 본다', () {
      final t = parseServerTime('2026-09-16T22:19:16');
      expect(t, DateTime.utc(2026, 9, 16, 13, 19, 16));
    });

    test('+09:00 이 붙어 오면 그대로 해석한다', () {
      expect(
        parseServerTime('2026-09-16T22:19:16+09:00'),
        DateTime.utc(2026, 9, 16, 13, 19, 16),
      );
    });

    test('Z 와 다른 오프셋은 KST 보정을 하지 않는다', () {
      expect(parseServerTime('2026-09-16T22:19:16Z'), DateTime.utc(2026, 9, 16, 22, 19, 16));
      expect(
        parseServerTime('2026-09-16T22:19:16-05:00'),
        DateTime.utc(2026, 9, 17, 3, 19, 16),
      );
    });

    test('문자열이 아니거나 비었거나 깨졌으면 null', () {
      expect(parseServerTime(null), isNull);
      expect(parseServerTime(123), isNull);
      expect(parseServerTime(''), isNull);
      expect(parseServerTime('not-a-date'), isNull);
    });
  });

  group('minutesSince', () {
    final now = DateTime.utc(2026, 12, 7, 12);

    test('지난 분을 센다(내림)', () {
      expect(minutesSince(now.subtract(const Duration(minutes: 5)), now), 5);
      expect(minutesSince(now.subtract(const Duration(seconds: 119)), now), 1);
      expect(minutesSince(now.subtract(const Duration(seconds: 59)), now), 0);
    });

    test('null 이면 0', () {
      expect(minutesSince(null, now), 0);
    });

    test('미래(기기 시계가 서버보다 앞섬)면 0', () {
      expect(minutesSince(now.add(const Duration(minutes: 10)), now), 0);
    });

    test('같은 시각이면 0', () {
      expect(minutesSince(now, now), 0);
    });
  });
}
