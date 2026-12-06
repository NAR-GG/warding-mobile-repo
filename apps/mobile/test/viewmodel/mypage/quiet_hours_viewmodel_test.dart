import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fpdart/fpdart.dart';
import 'package:mocktail/mocktail.dart';
import 'package:warding/core/error/failure.dart';
import 'package:warding/features/auth/data/auth_service.dart';
import 'package:warding/features/mypage/presentation/viewmodels/quiet_hours_viewmodel.dart';
import 'package:warding/features/notification/domain/quiet_hours.dart';
import 'package:warding/features/notification/domain/repositories/quiet_hours_repository.dart';

class MockQuietHoursRepository extends Mock implements QuietHoursRepository {}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late MockQuietHoursRepository repo;
  const server = QuietHours(
    enabled: true,
    start: TimeOfDay(hour: 23, minute: 0),
    end: TimeOfDay(hour: 7, minute: 0),
  );

  setUpAll(() {
    registerFallbackValue(QuietHours.initial);
  });

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({'jwt': 'test-jwt'});
    AuthService.instance.resetJwtCacheForTesting();
    repo = MockQuietHoursRepository();
    when(() => repo.fetch()).thenAnswer((_) async => right(server));
  });

  Future<QuietHoursViewModel> make() async {
    final vm = QuietHoursViewModel(repository: repo);
    await pumpEventQueue();
    return vm;
  }

  test('로그인 상태면 서버 설정을 불러온다', () async {
    final vm = await make();
    expect(vm.loggedIn, isTrue);
    expect(vm.isLoading, isFalse);
    expect(vm.settings, same(server));
    vm.dispose();
  });

  test('비회원이면 API 를 부르지 않고 섹션을 숨긴다', () async {
    FlutterSecureStorage.setMockInitialValues({});
    AuthService.instance.resetJwtCacheForTesting();
    final vm = await make();
    expect(vm.loggedIn, isFalse);
    expect(vm.isLoading, isFalse);
    verifyNever(() => repo.fetch());
    vm.dispose();
  });

  test('조회가 실패하면 초기값을 유지한다', () async {
    when(() => repo.fetch()).thenAnswer((_) async => left(const NetworkFailure()));
    final vm = await make();
    expect(vm.settings.enabled, QuietHours.initial.enabled);
    expect(vm.settings.start, QuietHours.initial.start);
    expect(vm.isLoading, isFalse);
    vm.dispose();
  });

  test('토글은 저장하고 서버가 돌려준 값을 쓴다', () async {
    when(() => repo.update(any())).thenAnswer(
      (inv) async => right(inv.positionalArguments.first as QuietHours),
    );
    final vm = await make();
    await vm.setEnabled(false);
    final sent = verify(() => repo.update(captureAny())).captured.single as QuietHours;
    expect(sent.enabled, isFalse);
    expect(sent.start, server.start);
    expect(sent.end, server.end);
    expect(vm.settings.enabled, isFalse);
    expect(vm.isSaving, isFalse);
    expect(vm.errorMessage, isNull);
    vm.dispose();
  });

  test('저장이 실패하면 이전 값으로 되돌리고 문구를 세운다', () async {
    when(() => repo.update(any())).thenAnswer((_) async => left(const NetworkFailure()));
    final vm = await make();
    await vm.setStart(const TimeOfDay(hour: 22, minute: 0));
    expect(vm.settings.start, server.start); // 되돌렸다
    expect(vm.errorMessage, isNotNull);
    expect(vm.isSaving, isFalse);
    vm.dispose();
  });

  test('켜진 상태에서 시작 == 종료면 왕복 없이 막는다', () async {
    final vm = await make();
    await vm.setEnd(server.start);
    verifyNever(() => repo.update(any()));
    expect(vm.errorMessage, isNotNull);
    expect(vm.settings.end, server.end); // 값은 바뀌지 않았다
    vm.dispose();
  });

  test('꺼진 상태에서는 시작 == 종료여도 저장한다(서버 계약은 켜질 때만 검사)', () async {
    when(() => repo.fetch()).thenAnswer(
      (_) async => right(server.copyWith(enabled: false)),
    );
    when(() => repo.update(any())).thenAnswer(
      (inv) async => right(inv.positionalArguments.first as QuietHours),
    );
    final vm = await make();
    await vm.setEnd(server.start);
    verify(() => repo.update(any())).called(1);
    expect(vm.errorMessage, isNull);
    vm.dispose();
  });

  test('저장 중에는 추가 요청을 무시한다(연타 방지)', () async {
    final gate = Completer<Either<Failure, QuietHours>>();
    when(() => repo.update(any())).thenAnswer((_) => gate.future);
    final vm = await make();
    final first = vm.setEnabled(false);
    expect(vm.isSaving, isTrue);
    await vm.setStart(const TimeOfDay(hour: 1, minute: 0));
    verify(() => repo.update(any())).called(1);
    gate.complete(right(server.copyWith(enabled: false)));
    await first;
    expect(vm.isSaving, isFalse);
    vm.dispose();
  });

  test('다음 저장 시도는 이전 오류 문구를 비운다', () async {
    when(() => repo.update(any())).thenAnswer((_) async => left(const NetworkFailure()));
    final vm = await make();
    await vm.setEnabled(false);
    expect(vm.errorMessage, isNotNull);
    when(() => repo.update(any())).thenAnswer(
      (inv) async => right(inv.positionalArguments.first as QuietHours),
    );
    await vm.setEnabled(false);
    expect(vm.errorMessage, isNull);
    vm.dispose();
  });

  test('상태가 바뀌면 리스너에 통지한다(초기에는 dispose 상태가 아니다)', () async {
    when(() => repo.update(any())).thenAnswer(
      (inv) async => right(inv.positionalArguments.first as QuietHours),
    );
    final vm = await make();
    var n = 0;
    vm.addListener(() => n++);
    await vm.setEnabled(false);
    expect(n, greaterThanOrEqualTo(2)); // 저장 시작 + 끝
    vm.dispose();
  });

  test('dispose 뒤에 늦게 온 조회·저장 응답은 통지하지 않는다', () async {
    final gate = Completer<Either<Failure, QuietHours>>();
    when(() => repo.fetch()).thenAnswer((_) => gate.future);
    final vm = QuietHoursViewModel(repository: repo);
    await pumpEventQueue();
    vm.dispose();
    gate.complete(right(server)); // dispose 후 notifyListeners 면 FlutterError
    await pumpEventQueue();
  });

  test('비회원 → 로그인 상태로 되돌아오면 섹션을 다시 보인다', () async {
    FlutterSecureStorage.setMockInitialValues({});
    AuthService.instance.resetJwtCacheForTesting();
    final vm = await make();
    expect(vm.loggedIn, isFalse);
    FlutterSecureStorage.setMockInitialValues({'jwt': 'test-jwt'});
    AuthService.instance.resetJwtCacheForTesting();
    await vm.load();
    expect(vm.loggedIn, isTrue);
    expect(vm.settings, same(server));
    vm.dispose();
  });
}
