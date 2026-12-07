
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

import 'package:warding/features/notice/domain/notice.dart';
import 'package:warding/features/notice/domain/repositories/notice_repository.dart';
import 'package:warding/features/notice/presentation/viewmodels/notice_detail_viewmodel.dart';

class _MockRepo extends Mock implements NoticeRepository {}

Notice _notice({int id = 1, DateTime? publishedAt}) => Notice(
  id: id,
  title: 't',
  content: 'c',
  pinned: false,
  publishedAt: publishedAt,
);

void main() {
  late _MockRepo repo;

  setUp(() => repo = _MockRepo());

  group('NoticeDetailViewModel.markViewed', () {
    test('발행된 공지는 id 로 조회수 집계를 요청한다', () {
      when(() => repo.markViewed(any())).thenAnswer((_) async {});

      NoticeDetailViewModel(
        repository: repo,
      ).markViewed(_notice(id: 42, publishedAt: DateTime.utc(2026)));

      verify(() => repo.markViewed(42)).called(1);
    });

    test('임시저장 공지는 집계하지 않는다', () {
      NoticeDetailViewModel(repository: repo).markViewed(_notice(id: 7));

      verifyNever(() => repo.markViewed(any()));
    });
  });
}
