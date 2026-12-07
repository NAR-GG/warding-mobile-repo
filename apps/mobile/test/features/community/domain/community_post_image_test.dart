import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/community/domain/community_post_image.dart';

void main() {
  group('CommunityPostImage.fromJson', () {
    test('id 와 url 을 채운다', () {
      final image = CommunityPostImage.fromJson({'id': 12, 'url': 'https://x/y.png'});

      expect(image.id, 12);
      expect(image.url, 'https://x/y.png');
    });

    test('id 가 실수(num)여도 정수로 바꾼다', () {
      expect(CommunityPostImage.fromJson({'id': 7.0, 'url': ''}).id, 7);
    });

    test('필드가 없거나 null 이면 id 0, url 빈 문자열이다', () {
      final a = CommunityPostImage.fromJson({});
      final b = CommunityPostImage.fromJson({'id': null, 'url': null});

      expect(a.id, 0);
      expect(a.url, '');
      expect(b.id, 0);
      expect(b.url, '');
    });
  });
}
