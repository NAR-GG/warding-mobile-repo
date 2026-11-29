import 'package:warding/features/solo_rank/domain/solo_rank_models.dart';

// 솔랭 조회 결과 모델. 소스가 돌려주고 규칙(solo_rank_rules)이 해석한다.
//
// `data/` 에 있었는데 규칙 파일이 이걸 참조해 domain → data 역방향이 됐다.
// 파싱 로직이 없는 순수 모델이라 domain 이 맞는 자리다.
class SoloRankSnapshot {
  const SoloRankSnapshot({required this.live, required this.finished});

  final List<LiveSoloPlayer> live;
  final List<FinishedSoloPlayer> finished;
}

/// 응원 전송 결과 — 서버 기준 이 판 합계와 내가 보낸 수.
class CheerResult {
  const CheerResult({required this.total, required this.mine});

  final int total;
  final int mine;
}

/// 서버가 응원을 받지 않는다고 답했다(409 솔랭 중 아님 / 400 count 범위 밖).
/// 재시도해도 같은 결과라 호출부는 미결 응원을 버린다.
class CheerRejected implements Exception {
  const CheerRejected(this.statusCode);

  final int statusCode;

  @override
  String toString() => 'CheerRejected($statusCode)';
}
