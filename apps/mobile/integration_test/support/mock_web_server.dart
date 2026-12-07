import 'dart:async';
import 'dart:convert';
import 'dart:io';

/// e2e 용 가짜 웹 서버. 실제 웹(Next) 대신 모든 경로에 같은 HTML 을 내려 준다.
///
/// 페이지는 ① 로드되면 Stage A `ready` 를 보내고 ② 네이티브가 `__wardingReceive` 로
/// 보낸 메시지를 `/__report` 로 서버에 알리고 ③ `/__cmd` 를 폴링해 테스트가 시킨
/// 브리지 메시지를 네이티브로 보낸다. integration_test 는 웹뷰 DOM 을 볼 수 없어서,
/// 이 왕복으로 브리지 계약을 검증한다.
class MockWebServer {
  MockWebServer._(this._server);

  static const int port = 3199;
  static const String origin = 'http://localhost:$port';

  final HttpServer _server;

  /// 받은 페이지 요청(경로, Cookie 헤더) 순서대로.
  final List<({String path, String cookie})> pageRequests = [];

  /// 네이티브 → 웹으로 온 메시지(경로, 원문 JSON).
  final List<({String path, Map<String, dynamic> json})> received = [];

  final Map<String, List<Map<String, dynamic>>> _commands = {};

  /// `/api/auth/refresh` 호출 수와 응답. [refreshStatus] 가 401 이면 리프레시 토큰이
  /// 무효로 확정된 경우를 흉내 낸다.
  int refreshCalls = 0;
  int refreshStatus = 200;
  String refreshedJwt = '';

  /// 경로별 마지막 `/__cmd` 폴링 시각 — 페이지의 JS 가 살아 있는지 본다.
  final Map<String, DateTime> lastPoll = {};

  static Future<MockWebServer> start() async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, port);
    final mock = MockWebServer._(server);
    server.listen(mock._handle);
    return mock;
  }

  Future<void> close() => _server.close(force: true);

  /// [path] 페이지가 다음 폴링에서 브리지 메시지를 보내게 한다.
  void send(String path, Map<String, dynamic> message) {
    _commands.putIfAbsent(path, () => []).add(message);
  }

  Map<String, dynamic>? firstReceived(
    String path,
    bool Function(Map<String, dynamic>) test,
  ) {
    for (final r in received) {
      if (r.path == path && test(r.json)) return r.json;
    }
    return null;
  }

  Future<void> _handle(HttpRequest req) async {
    final p = req.uri.path;
    if (p == '/__report') {
      final body =
          jsonDecode(await utf8.decoder.bind(req).join())
              as Map<String, dynamic>;
      final msg = jsonDecode(body['msg'] as String) as Map<String, dynamic>;
      received.add((path: body['path'] as String, json: msg));
      req.response.statusCode = 204;
    } else if (p == '/__cmd') {
      final q = req.uri.queryParameters['path'] ?? '';
      lastPoll[q] = DateTime.now();
      final list = _commands[q];
      req.response.headers.contentType = ContentType.json;
      if (list != null && list.isNotEmpty) {
        req.response.write(jsonEncode(List.of(list)));
        list.clear();
      }
    } else if (p == '/api/auth/refresh') {
      refreshCalls++;
      req.response.statusCode = refreshStatus;
      req.response.headers.contentType = ContentType.json;
      if (refreshStatus == 200) {
        req.response.write(
          jsonEncode({
            'accessToken': refreshedJwt,
            'refreshToken': 'e2e-refresh-2',
          }),
        );
      } else {
        req.response.write('{}');
      }
    } else if (p.startsWith('/api/')) {
      // API_HOST 도 이쪽을 보게 한다. 빈 객체 200 — 401 이면 앱이 자동 로그아웃한다.
      req.response.headers.contentType = ContentType.json;
      req.response.write('{}');
    } else if (p == '/favicon.ico' || p.startsWith('/_next')) {
      req.response.statusCode = 404;
    } else {
      pageRequests.add((
        path: p,
        cookie: req.headers.value(HttpHeaders.cookieHeader) ?? '',
      ));
      req.response.headers.contentType = ContentType.html;
      req.response.write(_page);
    }
    await req.response.close();
  }

  /// 가짜 JWT — `exp`(초)만 담는다. 서명은 검증하지 않는다.
  static String fakeJwt({required DateTime exp, String tag = 'a'}) {
    String b64(Object o) =>
        base64Url.encode(utf8.encode(jsonEncode(o))).replaceAll('=', '');
    return '${b64({'alg': 'none'})}.'
        '${b64({'exp': exp.millisecondsSinceEpoch ~/ 1000, 'tag': tag})}.sig';
  }

  static const String _page = '''<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#101010;color:#fff"><div style="height:3000px">mock</div>
<script>
var P = location.pathname;
window.__wardingReceive = function (s) {
  fetch('/__report', {method: 'POST', body: JSON.stringify({path: P, msg: s})});
};
// 실제 웹(`shared/bridge`)과 같이 로드 때 잡힌 `window.WardingBridge` 로 보낸다.
function post(o) {
  try {
    WardingBridge.postMessage(JSON.stringify(o));
  } catch (e) {
    fetch('/__report', {method: 'POST', body: JSON.stringify({path: P, msg: JSON.stringify({type: 'post-error', err: String(e)})})});
  }
}
post({stage: 'a', type: 'ready', at: 1});
setInterval(function () {
  fetch('/__cmd?path=' + encodeURIComponent(P)).then(function (r) { return r.text(); })
    .then(function (t) { if (t) JSON.parse(t).forEach(post); });
}, 150);
</script></body></html>''';
}
