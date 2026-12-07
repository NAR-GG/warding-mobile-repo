import 'package:flutter_test/flutter_test.dart';
import 'package:warding/core/util/korean_particle.dart';

void main() {
  group('particleEuro', () {
    test('받침이 있으면 으로', () {
      expect(particleEuro('젠지'), '로'); // 지 — 받침 없음
      expect(particleEuro('한화생명'), '으로'); // 명 — ㅇ 받침
      expect(particleEuro('농심'), '으로'); // 심 — ㅁ 받침
      expect(particleEuro('각'), '으로'); // 0xAC01 — 한글 범위 시작 직후
    });

    test('받침이 없으면 로', () {
      expect(particleEuro('가'), '로'); // 0xAC00 — 범위 시작, 받침 없음
      expect(particleEuro('T1 로'), '로');
      expect(particleEuro('디플러스 기아'), '로'); // 아 — 받침 없음
    });

    test('ㄹ 받침은 로', () {
      expect(particleEuro('서울'), '로'); // 울 — ㄹ
      expect(particleEuro('갈'), '로');
    });

    test('ㄹ 이외의 받침 중 ㄹ 바로 옆 받침(ㄷ·ㅁ)은 으로', () {
      expect(particleEuro('곧'), '으로'); // ㄷ — jongseong 7
      expect(particleEuro('감'), '으로'); // ㅁ — jongseong 16 (ㄹ 은 8)
      expect(particleEuro('값'), '으로'); // ㅄ — jongseong 18
      expect(particleEuro('갉'), '으로'); // ㄺ — jongseong 9 (겹받침 ≠ 홑 ㄹ)
    });

    test('한글이 아닌 문자로 끝나면 기본 으로', () {
      expect(particleEuro('LCK'), '으로');
      expect(particleEuro('T1'), '으로');
      expect(particleEuro('abc!'), '으로');
    });

    test('빈 문자열은 으로', () {
      expect(particleEuro(''), '으로');
    });

    test('한글 유니코드 범위 끝(힣)은 한글로 본다', () {
      expect(particleEuro('힣'), '으로'); // 0xD7A3 — ㅎ 받침
      // 범위 바로 밖(0xD7A4)은 한글이 아니라 기본값
      expect(particleEuro(String.fromCharCode(0xD7A4)), '으로');
      // 범위 바로 앞(0xABFF)도 기본값
      expect(particleEuro(String.fromCharCode(0xABFF)), '으로');
    });
  });
}
