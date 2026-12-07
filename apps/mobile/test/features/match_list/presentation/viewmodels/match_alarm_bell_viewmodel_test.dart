import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:fpdart/fpdart.dart';
import 'package:mocktail/mocktail.dart';

import 'package:warding/core/error/failure.dart';
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/features/match_detail/domain/repositories/match_subscription_repository.dart';
import 'package:warding/features/match_list/presentation/viewmodels/match_alarm_bell_viewmodel.dart';

class _MockRepo extends Mock implements MatchSubscriptionRepository {}

class _MockAuth extends Mock implements AuthService {}

void main() {
  late _MockRepo repo;
  late _MockAuth auth;
  late MatchAlarmBellViewModel vm;

  void stubIds(Either<Failure, Set<String>> result) {
    when(() => repo.subscribedMatchIds()).thenAnswer((_) async => result);
  }

  setUp(() {
    repo = _MockRepo();
    auth = _MockAuth();
    when(() => auth.jwt).thenAnswer((_) async => 'jwt');
    vm = MatchAlarmBellViewModel(matchId: 'm1', repository: repo, auth: auth);
  });

  test('생성만으로는 조회하지 않고 미구독이다', () {
    expect(vm.subscribed, isFalse);
    expect(vm.matchId, 'm1');
    verifyNever(() => repo.subscribedMatchIds());
  });

  test('목록에 이 경기가 있으면 구독으로 바꾸고 알린다', () async {
    stubIds(const Right({'m0', 'm1'}));
    var notified = 0;
    vm.addListener(() => notified++);

    await vm.load();

    expect(vm.subscribed, isTrue);
    expect(notified, 1);
  });

  test('목록에 없으면 미구독으로 두고 알리지 않는다', () async {
    stubIds(const Right({'m2'}));
    var notified = 0;
    vm.addListener(() => notified++);

    await vm.load();

    expect(vm.subscribed, isFalse);
    expect(notified, 0);
  });

  test('구독이던 경기가 목록에서 빠지면 미구독으로 내린다', () async {
    stubIds(const Right({'m1'}));
    await vm.load();
    stubIds(const Right({}));

    await vm.load();

    expect(vm.subscribed, isFalse);
  });

  test('비회원은 조회하지 않는다', () async {
    when(() => auth.jwt).thenAnswer((_) async => null);

    await vm.load();

    expect(vm.subscribed, isFalse);
    verifyNever(() => repo.subscribedMatchIds());
  });

  test('빈 토큰도 비회원으로 본다', () async {
    when(() => auth.jwt).thenAnswer((_) async => '');

    await vm.load();

    verifyNever(() => repo.subscribedMatchIds());
  });

  test('조회 실패는 현재 값을 유지한다', () async {
    stubIds(const Right({'m1'}));
    await vm.load();
    stubIds(const Left(NetworkFailure()));

    await vm.load();

    expect(vm.subscribed, isTrue);
  });

  test('applyResult 는 값이 바뀔 때만 알린다', () {
    var notified = 0;
    vm.addListener(() => notified++);

    vm.applyResult(subscribed: false);
    expect(notified, 0);
    vm.applyResult(subscribed: true);
    expect(vm.subscribed, isTrue);
    expect(notified, 1);
    vm.applyResult(subscribed: true);
    expect(notified, 1);
  });

  test('dispose 뒤에는 applyResult 가 무시된다', () {
    vm.dispose();

    vm.applyResult(subscribed: true);

    expect(vm.subscribed, isFalse);
  });

  test('dispose 뒤에 조회가 끝나도 값을 바꾸지 않는다', () async {
    final completer = Completer<Either<Failure, Set<String>>>();
    when(() => repo.subscribedMatchIds()).thenAnswer((_) => completer.future);

    final future = vm.load();
    await pumpEventQueue();
    vm.dispose();
    completer.complete(const Right({'m1'}));
    await future;

    expect(vm.subscribed, isFalse);
  });
}
