import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:warding/core/data/failure_mapper.dart';
import 'package:warding/core/error/api_status_exception.dart';
import 'package:warding/core/error/failure.dart';

void main() {
  group('toFailure', () {
    test('401 과 403 은 UnauthorizedFailure 이고 원인을 보존한다', () {
      for (final code in [401, 403]) {
        final cause = ApiStatusException(code);

        final failure = toFailure(cause);

        expect(failure, isA<UnauthorizedFailure>(), reason: '$code');
        expect(failure.cause, same(cause));
      }
    });

    test('그 밖의 상태 코드는 ServerFailure 에 코드를 싣는다', () {
      for (final code in [400, 404, 429, 500, 503]) {
        final failure = toFailure(ApiStatusException(code));

        expect(failure, isA<ServerFailure>(), reason: '$code');
        expect((failure as ServerFailure).statusCode, code);
      }
    });

    test('400 과 402 는 인증 실패로 보지 않는다', () {
      expect(toFailure(const ApiStatusException(402)), isNot(isA<UnauthorizedFailure>()));
      expect(toFailure(const ApiStatusException(400)), isNot(isA<UnauthorizedFailure>()));
    });

    test('SocketException 과 TimeoutException 은 NetworkFailure 다', () {
      final socket = const SocketException('down');
      final timeout = TimeoutException('slow');

      expect(toFailure(socket), isA<NetworkFailure>());
      expect(toFailure(socket).cause, same(socket));
      expect(toFailure(timeout), isA<NetworkFailure>());
      expect(toFailure(timeout).cause, same(timeout));
    });

    test('FormatException 과 TypeError 는 ParseFailure 다', () {
      const format = FormatException('bad');
      Object typeError() {
        try {
          final Object value = 1;
          return value as String;
        } catch (e) {
          return e;
        }
      }
      final type = typeError();

      expect(toFailure(format), isA<ParseFailure>());
      expect(toFailure(format).cause, same(format));
      expect(type, isA<TypeError>());
      expect(toFailure(type), isA<ParseFailure>());
    });

    test('알 수 없는 예외는 상태 코드 없는 ServerFailure 다', () {
      final cause = StateError('x');

      final failure = toFailure(cause, op: 'test');

      expect(failure, isA<ServerFailure>());
      expect((failure as ServerFailure).statusCode, isNull);
      expect(failure.cause, same(cause));
    });
  });
}
