import 'dart:async';
import 'dart:io';

/// 화면 캡처 요청. integration_test 는 플랫폼 뷰(웹뷰)를 못 찍으므로, 호스트에서 도는
/// 감시 스크립트(`xcrun simctl io <기기> screenshot`)가 대신 찍는다.
///
/// `--dart-define=E2E_SHOT_DIR=<호스트 절대경로>` 를 줬을 때만 동작한다(시뮬레이터 앱은
/// 호스트 파일시스템에 쓸 수 있다). 미지정(CI)이면 아무것도 하지 않는다. 요청 파일
/// `<이름>.req` 를 쓰고, 감시 스크립트가 `<이름>.png` 를 만들면 돌아온다(최대 [wait]).
const String _dir = String.fromEnvironment('E2E_SHOT_DIR');

Future<void> shot(
  String name, {
  Duration wait = const Duration(seconds: 15),
}) async {
  if (_dir.isEmpty) return;
  try {
    await Directory(_dir).create(recursive: true);
    final png = File('$_dir/$name.png');
    if (png.existsSync()) png.deleteSync();
    File('$_dir/$name.req').writeAsStringSync('1');
    final end = DateTime.now().add(wait);
    while (!png.existsSync() && DateTime.now().isBefore(end)) {
      await Future<void>.delayed(const Duration(milliseconds: 200));
    }
  } catch (_) {
    // 캡처 실패가 테스트를 깨뜨리지 않게 한다.
  }
}
