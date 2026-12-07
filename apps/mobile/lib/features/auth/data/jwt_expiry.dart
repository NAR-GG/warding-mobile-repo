import 'dart:convert';

/// JWT payload 의 `exp`(초 단위 Unix 시각)를 읽어 만료 여부를 판정한다.
///
/// **서명은 검증하지 않는다.** 서버가 하는 일이고, 여기서는 "곧 쓸모없어질
/// 토큰을 쿠키로 심지 않기" 위한 사전 판단일 뿐이다. 형식을 못 읽으면
/// "알 수 없음"(null/false)으로 두어 기존 동작(그대로 심고, 서버가 판단)을
/// 유지한다 — 추측으로 만료 처리해 멀쩡한 로그인을 갱신·로그아웃시키지 않는다.
DateTime? jwtExpiry(String jwt) {
  final parts = jwt.split('.');
  if (parts.length != 3) return null;
  try {
    final payload = utf8.decode(
      base64Url.decode(base64Url.normalize(parts[1])),
    );
    final json = jsonDecode(payload);
    if (json is! Map<String, dynamic>) return null;
    final exp = json['exp'];
    if (exp is! num || !exp.isFinite) return null;
    return DateTime.fromMillisecondsSinceEpoch(
      (exp * 1000).round(),
      isUtc: true,
    );
  } catch (_) {
    return null;
  }
}

/// 만료됐거나 [margin] 안에 만료되면 true. `exp` 를 모르면 false.
bool jwtNeedsRefresh(
  String jwt, {
  DateTime? now,
  Duration margin = const Duration(seconds: 60),
}) {
  final exp = jwtExpiry(jwt);
  if (exp == null) return false;
  final current = (now ?? DateTime.now()).toUtc();
  return !exp.isAfter(current.add(margin));
}
