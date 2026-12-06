import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/community/domain/community_poll.dart';

void main() {
  test('fromJson 이 모든 필드를 매핑한다', () {
    final poll = CommunityPoll.fromJson({
      'id': 7,
      'question': '오늘 승자는?',
      'totalVotes': 12,
      'resultsVisible': true,
      'allowMultiple': true,
      'closesAt': '2026-12-08T09:00:00Z',
      'closed': true,
      'myOptionIds': [2, 3],
      'options': [
        {'id': 1, 'label': 'T1', 'voteCount': 5},
        {'id': 2, 'label': '젠지', 'voteCount': 7},
      ],
    });
    expect(poll.id, 7);
    expect(poll.question, '오늘 승자는?');
    expect(poll.totalVotes, 12);
    expect(poll.resultsVisible, isTrue);
    expect(poll.allowMultiple, isTrue);
    expect(poll.closesAt, DateTime.utc(2026, 12, 8, 9));
    expect(poll.closed, isTrue);
    expect(poll.myOptionIds, {2, 3});
    expect(poll.voted, isTrue);
    expect(poll.options.map((o) => o.label), ['T1', '젠지']);
    expect(poll.options.map((o) => o.voteCount), [5, 7]);
  });

  test('필드가 없으면 안전한 기본값이다', () {
    final poll = CommunityPoll.fromJson({});
    expect(poll.id, 0);
    expect(poll.question, '');
    expect(poll.totalVotes, 0);
    expect(poll.resultsVisible, isFalse);
    expect(poll.allowMultiple, isFalse);
    expect(poll.closesAt, isNull);
    expect(poll.closed, isFalse);
    expect(poll.myOptionIds, isEmpty);
    expect(poll.voted, isFalse);
    expect(poll.options, isEmpty);
  });

  test('결과 비공개면 선택지 표 수는 null 이다', () {
    final poll = CommunityPoll.fromJson({
      'resultsVisible': false,
      'options': [
        {'id': 1, 'label': 'A'},
      ],
    });
    expect(poll.options.single.voteCount, isNull);
    expect(poll.options.single.id, 1);
  });

  test('숫자가 double 로 와도 받는다', () {
    final poll = CommunityPoll.fromJson({'id': 3.0, 'totalVotes': 4.0});
    expect(poll.id, 3);
    expect(poll.totalVotes, 4);
  });


  test('생성자 기본값: 단일 선택·진행 중·투표 안 함', () {
    const poll = CommunityPoll(
      id: 1,
      question: 'q',
      totalVotes: 0,
      resultsVisible: false,
      options: [],
    );
    expect(poll.allowMultiple, isFalse);
    expect(poll.closed, isFalse);
    expect(poll.closesAt, isNull);
    expect(poll.myOptionIds, isEmpty);
    expect(poll.voted, isFalse);
  });

  test('선택지 필드가 없으면 id 0·빈 라벨', () {
    final o = CommunityPollOption.fromJson({});
    expect(o.id, 0);
    expect(o.label, '');
    expect(o.voteCount, isNull);
  });
}
