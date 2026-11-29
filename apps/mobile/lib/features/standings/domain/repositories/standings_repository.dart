import 'package:fpdart/fpdart.dart';

import 'package:warding/core/error/failure.dart';
import 'package:warding/features/standings/domain/standing.dart';

/// 리그 순위표 조회.
abstract interface class StandingsRepository {
  Future<Either<Failure, StandingsResult>> fetchStandings(String league);
}
