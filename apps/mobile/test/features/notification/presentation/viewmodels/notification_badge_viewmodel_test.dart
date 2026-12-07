import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:fpdart/fpdart.dart';
import 'package:mocktail/mocktail.dart';

import 'package:warding/core/error/failure.dart';
import 'package:warding/features/notification/domain/member_notification.dart';
import 'package:warding/features/notification/domain/repositories/member_notification_repository.dart';
import 'package:warding/features/notification/presentation/viewmodels/notification_badge_viewmodel.dart';

class _MockRepo extends Mock implements MemberNotificationRepository {}

MemberNotificationPage _page(int unread) => MemberNotificationPage(
  notifications: const [],
  unreadCount: unread,
  page: 0,
  size: 1,
  totalElements: 0,
  totalPages: 0,
);

void main() {
  late _MockRepo repo;
  late NotificationBadgeViewModel vm;

  void stub(Either<Failure, MemberNotificationPage> result) {
    when(
      () => repo.fetchNotifications(page: 0, size: 1),
    ).thenAnswer((_) async => result);
  }

  setUp(() {
    repo = _MockRepo();
    vm = NotificationBadgeViewModel(repository: repo);
  });

  test('생성만으로는 조회하지 않고 0 으로 시작한다', () {
    verifyNever(
      () => repo.fetchNotifications(
        page: any(named: 'page'),
        size: any(named: 'size'),
      ),
    );
    expect(vm.unreadCount, 0);
  });

  test('refresh 는 첫 페이지 크기 1 로 조회해 미읽음 수를 반영한다', () async {
    stub(Right(_page(5)));
    var notified = 0;
    vm.addListener(() => notified++);

    await vm.refresh();

    expect(vm.unreadCount, 5);
    expect(notified, 1);
    verify(() => repo.fetchNotifications(page: 0, size: 1)).called(1);
  });

  test('수가 같으면 알리지 않는다', () async {
    stub(Right(_page(3)));
    await vm.refresh();
    var notified = 0;
    vm.addListener(() => notified++);

    await vm.refresh();

    expect(vm.unreadCount, 3);
    expect(notified, 0);
  });

  test('실패하면 0 으로 내려 배지를 숨긴다', () async {
    stub(Right(_page(4)));
    await vm.refresh();
    stub(const Left(UnauthorizedFailure()));

    await vm.refresh();

    expect(vm.unreadCount, 0);
  });

  test('처음부터 실패하면 0 을 유지하고 알리지 않는다', () async {
    stub(const Left(NetworkFailure()));
    var notified = 0;
    vm.addListener(() => notified++);

    await vm.refresh();

    expect(vm.unreadCount, 0);
    expect(notified, 0);
  });

  test('dispose 뒤에 응답이 와도 값을 바꾸지 않는다', () async {
    final completer = Completer<Either<Failure, MemberNotificationPage>>();
    when(
      () => repo.fetchNotifications(page: 0, size: 1),
    ).thenAnswer((_) => completer.future);

    final future = vm.refresh();
    vm.dispose();
    completer.complete(Right(_page(9)));
    await future;

    expect(vm.unreadCount, 0);
  });
}
