
import 'package:flutter_test/flutter_test.dart';
import 'package:warding/features/community/domain/community_permission.dart';

/// 커뮤니티의 비자명한 로직은 "여기에 글을 쓸 수 있는가" 하나다. 목록·상세
/// 렌더는 응답을 그대로 그리는 것뿐이라 테스트하지 않는다.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('canWriteToBoard', () {
    test('회원은 전체 게시판에 쓸 수 있다', () {
      expect(
        canWriteToBoard(loggedIn: true, myTeamId: 39, boardTeamId: null),
        isTrue,
      );
    });

    test('회원은 자기 응원팀 게시판에 쓸 수 있다', () {
      expect(
        canWriteToBoard(loggedIn: true, myTeamId: 39, boardTeamId: 39),
        isTrue,
      );
    });

    test('회원도 다른 팀 게시판에는 못 쓴다', () {
      expect(
        canWriteToBoard(loggedIn: true, myTeamId: 39, boardTeamId: 23),
        isFalse,
      );
    });

    test('응원팀 미설정 회원은 전체만 쓰고 팀 게시판은 못 쓴다', () {
      expect(
        canWriteToBoard(loggedIn: true, myTeamId: null, boardTeamId: null),
        isTrue,
      );
      expect(
        canWriteToBoard(loggedIn: true, myTeamId: null, boardTeamId: 39),
        isFalse,
      );
    });

    test('비회원은 전체 게시판도 못 쓴다', () {
      expect(
        canWriteToBoard(loggedIn: false, myTeamId: 39, boardTeamId: null),
        isFalse,
      );
      expect(
        canWriteToBoard(loggedIn: false, myTeamId: 39, boardTeamId: 39),
        isFalse,
      );
    });
  });
}
