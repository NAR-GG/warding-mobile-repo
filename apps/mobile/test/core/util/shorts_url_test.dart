import 'package:flutter_test/flutter_test.dart';

import 'package:warding/core/util/shorts_url.dart';

void main() {
  group('shortsLaunchUri', () {
    test('https 주소는 그대로 Uri 로 돌려준다', () {
      final uri = shortsLaunchUri('https://youtube.com/shorts/abc');

      expect(uri, isNotNull);
      expect(uri!.scheme, 'https');
      expect(uri.host, 'youtube.com');
      expect(uri.path, '/shorts/abc');
    });

    test('앞뒤 공백은 잘라낸다', () {
      expect(
        shortsLaunchUri('  https://youtu.be/x \n')?.toString(),
        'https://youtu.be/x',
      );
    });

    test('http·javascript·intent·file 스킴은 막는다', () {
      expect(shortsLaunchUri('http://youtube.com/shorts/a'), isNull);
      expect(shortsLaunchUri('javascript:alert(1)'), isNull);
      expect(shortsLaunchUri('intent://x#Intent;end'), isNull);
      expect(shortsLaunchUri('file:///etc/passwd'), isNull);
    });

    test('호스트가 없거나 빈 문자열이면 null 이다', () {
      expect(shortsLaunchUri(''), isNull);
      expect(shortsLaunchUri('https://'), isNull);
      expect(shortsLaunchUri('https:///path'), isNull);
      expect(shortsLaunchUri('youtube.com/shorts/a'), isNull);
    });

    test('스킴 대소문자는 Uri 가 소문자로 정규화해 통과한다', () {
      expect(shortsLaunchUri('HTTPS://youtube.com/a')?.scheme, 'https');
    });
  });
}
