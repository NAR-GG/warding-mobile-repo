// JWT 만료 판정 테스트. 토큰은 전부 테스트 안에서 만든 가짜다(서명 없음).

import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/auth/data/jwt_expiry.dart';

String _b64(Object json) =>
    base64Url.encode(utf8.encode(jsonEncode(json))).replaceAll('=', '');

String _fake(Map<String, Object?> payload) =>
    '${_b64({'alg': 'none'})}.${_b64(payload)}.sig';

void main() {
  final now = DateTime.utc(2026, 11, 25, 12);
  int sec(DateTime t) => t.millisecondsSinceEpoch ~/ 1000;

  test('exp 를 읽는다', () {
    final exp = now.add(const Duration(hours: 1));
    expect(jwtExpiry(_fake({'exp': sec(exp)})), exp);
  });

  test('이미 만료됐으면 갱신이 필요하다', () {
    final t = _fake({'exp': sec(now.subtract(const Duration(minutes: 5)))});
    expect(jwtNeedsRefresh(t, now: now), isTrue);
  });

  test('60초 안에 만료되면 갱신이 필요하다', () {
    final t = _fake({'exp': sec(now.add(const Duration(seconds: 30)))});
    expect(jwtNeedsRefresh(t, now: now), isTrue);
  });

  test('여유가 있으면 갱신하지 않는다', () {
    final t = _fake({'exp': sec(now.add(const Duration(minutes: 10)))});
    expect(jwtNeedsRefresh(t, now: now), isFalse);
  });

  test('패딩 없는 base64url·한글 클레임도 읽는다', () {
    final t = _fake({
      'name': '윤홍비',
      'exp': sec(now.add(const Duration(hours: 1))),
    });
    expect(jwtExpiry(t), isNotNull);
  });

  test('읽을 수 없는 토큰은 "알 수 없음" — 갱신을 강요하지 않는다', () {
    expect(jwtExpiry('not-a-jwt'), isNull);
    expect(jwtExpiry('a.b.c'), isNull);
    expect(jwtExpiry(_fake({'sub': 'x'})), isNull);
    expect(jwtExpiry(_fake({'exp': 'soon'})), isNull);
    expect(jwtNeedsRefresh('not-a-jwt', now: now), isFalse);
    expect(jwtNeedsRefresh('', now: now), isFalse);
  });


  group('기본 여유 시간(60초) 경계', () {
    test('정확히 60초 남았으면 갱신이 필요하다(isAfter 가 아니다)', () {
      final t = _fake({'exp': sec(now.add(const Duration(seconds: 60)))});
      expect(jwtNeedsRefresh(t, now: now), isTrue);
    });

    test('61초 남았으면 아직 괜찮다', () {
      final t = _fake({'exp': sec(now.add(const Duration(seconds: 61)))});
      expect(jwtNeedsRefresh(t, now: now), isFalse);
    });

    test('지정한 margin 을 존중한다', () {
      final t = _fake({'exp': sec(now.add(const Duration(seconds: 100)))});
      expect(jwtNeedsRefresh(t, now: now, margin: const Duration(seconds: 120)), isTrue);
      expect(jwtNeedsRefresh(t, now: now, margin: Duration.zero), isFalse);
    });
  });
}
