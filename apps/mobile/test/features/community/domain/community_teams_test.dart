import 'package:flutter_test/flutter_test.dart';
import 'package:fpdart/fpdart.dart';
import 'package:mocktail/mocktail.dart';

import 'package:warding/app/di_container.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/features/community/domain/community_teams.dart';
import 'package:warding/features/onboarding/domain/repositories/onboarding_repository.dart';
import 'package:warding/features/onboarding/domain/team.dart';

class _MockOnboarding extends Mock implements OnboardingRepository {}

const _t1 = Team(id: 1, name: 'T1 Esports', code: 'T1', imageUrl: '');
const _noCode = Team(id: 2, name: 'Nameless', code: '', imageUrl: '');

void main() {
  late _MockOnboarding repo;
  late OnboardingRepository original;

  setUp(() {
    original = di<OnboardingRepository>();
    repo = _MockOnboarding();
    di.unregister<OnboardingRepository>();
    di.registerSingleton<OnboardingRepository>(repo);
    communityTeams.value = const [];
  });

  tearDown(() {
    di.unregister<OnboardingRepository>();
    di.registerSingleton<OnboardingRepository>(original);
    communityTeams.value = const [];
  });

  group('loadCommunityTeams', () {
    test('성공하면 communityTeams 를 채운다', () async {
      when(() => repo.fetchTeams()).thenAnswer((_) async => const Right([_t1, _noCode]));

      await loadCommunityTeams();

      expect(communityTeams.value.map((t) => t.id), [1, 2]);
    });

    test('이미 채워져 있으면 다시 받지 않는다', () async {
      communityTeams.value = const [_t1];

      await loadCommunityTeams();

      verifyNever(() => repo.fetchTeams());
      expect(communityTeams.value, [_t1]);
    });

    test('실패하면 목록을 비워 둔 채 예외 없이 끝난다', () async {
      when(
        () => repo.fetchTeams(),
      ).thenAnswer((_) async => const Left(NetworkFailure()));

      await loadCommunityTeams();

      expect(communityTeams.value, isEmpty);
    });

    test('실패 뒤 다시 부르면 재시도한다', () async {
      var calls = 0;
      when(() => repo.fetchTeams()).thenAnswer((_) async {
        calls++;
        return calls == 1 ? const Left(NetworkFailure()) : const Right([_t1]);
      });

      await loadCommunityTeams();
      await loadCommunityTeams();

      expect(calls, 2);
      expect(communityTeams.value, [_t1]);
    });
  });

  group('communityTeam', () {
    test('id 로 팀을 찾는다', () {
      communityTeams.value = const [_t1, _noCode];

      expect(communityTeam(2), _noCode);
    });

    test('null id 와 없는 id 는 null 이다', () {
      communityTeams.value = const [_t1];

      expect(communityTeam(null), isNull);
      expect(communityTeam(99), isNull);
    });

    test('목록이 비어 있으면 null 이다', () {
      expect(communityTeam(1), isNull);
    });
  });

  group('communityTeamLabel', () {
    test('코드가 있으면 코드를 쓴다', () {
      communityTeams.value = const [_t1];

      expect(communityTeamLabel(1), 'T1');
    });

    test('코드가 비어 있으면 이름으로 대체한다', () {
      communityTeams.value = const [_noCode];

      expect(communityTeamLabel(2), 'Nameless');
    });

    test('전체 게시판(null)이나 못 찾는 팀은 빈 문자열이다', () {
      communityTeams.value = const [_t1];

      expect(communityTeamLabel(null), '');
      expect(communityTeamLabel(5), '');
    });
  });
}
