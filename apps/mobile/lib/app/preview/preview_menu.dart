import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:warding_tokens/app_colors.dart';

import 'package:warding/core/config/api_config.dart';
import 'package:warding/core/config/app_globals.dart';

/// 알파 빌드 전용 PR 프리뷰 — 작은 버튼 → 열린 PR 목록 → 고른 PR 의 Vercel 프리뷰로 웹뷰 주소를 바꾼다.
///
/// **`ApiConfig.previewMenu`(`--dart-define=PREVIEW_MENU=true`)일 때만 존재한다.** 스토어 빌드는 그 값이
/// false 라 호출부(`main.dart`)가 이 파일을 부르지 않고, 컴파일러가 통째로 지운다. 알파 빌드는
/// `alpha-build.yml` 이 TestFlight 내부 테스트로만 올린다.
///
/// - PR 목록·프리뷰 주소는 GitHub 공개 API 로 읽는다(레포가 공개라 토큰이 없다, IP 당 시간 60회).
///   포크 PR 은 뺀다 — 남의 코드가 내 로그인 쿠키와 브리지를 쓰게 되면 안 된다.
/// - 주소는 Vercel 이 이 레포에 남기는 배포(`Preview – warding-web`)의 `environment_url` 이고,
///   [_allowed] 로 우리 Vercel 팀 주소인지 한 번 더 본다.
/// - 프리뷰 화면도 **운영 API** 에 붙는다(웹 서버의 기본값). 쓰기는 실제 데이터를 바꾼다.
/// - 바꾸면 앱을 끈다 — 미리 데워 둔 웹뷰(`webview_warmup`)가 옛 주소를 들고 있어서, 다시 켜야 깨끗하다.
// ponytail: 알파 전용 도구라 문구를 i18n 에 넣지 않았다. 스토어 빌드에 들어가면 그때 옮긴다.
class PreviewHost {
  PreviewHost._();

  static const _key = 'preview_web_host';
  static const _accessCookie = 'warding_preview';
  static const _repo = 'NAR-GG/warding-mobile-repo';

  /// 우리 Vercel 팀(`hongbis-projects`)의 warding-web 프리뷰만 받는다.
  static final _allowed = RegExp(r'^https://preview\.warding\.kr$');

  /// 앱 시작 때(첫 웹뷰 전에) 저장해 둔 프리뷰 주소를 되살린다.
  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_key);
    final origin = saved != null && _allowed.hasMatch(saved) ? saved : null;
    ApiConfig.webViewHostOverride = origin;
    if (origin != null && ApiConfig.previewToken.isNotEmpty) {
      await WebViewCookieManager().setCookie(
        WebViewCookie(name: _accessCookie, value: ApiConfig.previewToken, domain: Uri.parse(origin).host),
      );
    }
  }

  static Future<void> _save(String? origin) async {
    final prefs = await SharedPreferences.getInstance();
    if (origin == null) {
      await prefs.remove(_key);
    } else {
      await prefs.setString(_key, origin);
    }
  }

  static Future<dynamic> _get(String path) async {
    final res = await http
        .get(Uri.parse('https://api.github.com/repos/$_repo$path'), headers: {'Accept': 'application/vnd.github+json'})
        .timeout(const Duration(seconds: 10));
    if (res.statusCode != 200) throw HttpException('GitHub ${res.statusCode}');
    return jsonDecode(res.body);
  }

  static Future<List<_Pr>> _openPrs() async {
    final list = await _get('/pulls?state=open&per_page=50') as List;
    return [
      for (final p in list)
        if (p['head']?['repo']?['full_name'] == _repo)
          _Pr(
            number: p['number'] as int,
            title: p['title'] as String,
            author: p['user']?['login'] as String? ?? '',
            sha: p['head']['sha'] as String,
            draft: p['draft'] == true,
          ),
    ];
  }

  /// PR 머리 커밋의 warding-web 프리뷰 주소. 아직 없거나(빌드 중·웹을 안 고친 PR) 실패했으면 null.
  static Future<String?> _previewOrigin(String sha) async {
    final deployments = await _get('/deployments?environment=preview&per_page=1') as List;
    if (deployments.isEmpty || deployments.first['sha'] != sha) return null;
    final statuses = await _get('/deployments/${deployments.first['id']}/statuses?per_page=1') as List;
    if (statuses.isEmpty || statuses.first['state'] != 'success') return null;
    final url = statuses.first['environment_url'] as String?;
    if (url == null) return null;
    final origin = Uri.parse(url).origin;
    return _allowed.hasMatch(origin) ? origin : null;
  }
}

class _Pr {
  const _Pr({required this.number, required this.title, required this.author, required this.sha, required this.draft});
  final int number;
  final String title;
  final String author;
  final String sha;
  final bool draft;
}

/// 화면 왼쪽 아래 작은 버튼. 프리뷰를 보는 중이면 빨간색으로 "PR 프리뷰" 를 띄워 운영 화면과 헷갈리지 않게 한다.
class PreviewButton extends StatelessWidget {
  const PreviewButton({super.key});

  @override
  Widget build(BuildContext context) {
    final on = ApiConfig.webViewHostOverride != null;
    return Positioned(
      left: 8,
      bottom: MediaQuery.paddingOf(context).bottom + 96,
      child: Material(
        color: on ? AppColors.narTextRed : AppColors.narDark600.withValues(alpha: 0.85),
        shape: const StadiumBorder(),
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: () {
            final ctx = navigatorKey.currentContext;
            if (ctx != null) _openSheet(ctx);
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            child: Text(
              on ? 'PR 프리뷰' : 'PR',
              style: const TextStyle(color: AppColors.narText, fontSize: 12, fontWeight: FontWeight.w700),
            ),
          ),
        ),
      ),
    );
  }
}

void _openSheet(BuildContext context) {
  showModalBottomSheet<void>(
    context: context,
    backgroundColor: AppColors.narDark600,
    isScrollControlled: true,
    builder: (_) => const _PreviewSheet(),
  );
}

class _PreviewSheet extends StatefulWidget {
  const _PreviewSheet();

  @override
  State<_PreviewSheet> createState() => _PreviewSheetState();
}

class _PreviewSheetState extends State<_PreviewSheet> {
  late final Future<List<_Pr>> _prs = PreviewHost._openPrs();
  int? _loading;
  String? _error;

  Future<void> _apply(String? origin) async {
    await PreviewHost._save(origin);
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => AlertDialog(
        title: const Text('앱을 다시 켜요'),
        content: Text(origin == null ? '운영 웹(warding.kr)으로 돌아가요.' : '$origin\n을 봐요. 프리뷰도 운영 API·데이터를 써요.'),
        actions: [TextButton(onPressed: () => exit(0), child: const Text('확인'))],
      ),
    );
  }

  Future<void> _pick(_Pr pr) async {
    setState(() {
      _loading = pr.number;
      _error = null;
    });
    try {
      final origin = await PreviewHost._previewOrigin(pr.sha);
      if (!mounted) return;
      if (origin == null) {
        setState(() => _error = '#${pr.number} 은 지금 프리뷰에 올라가 있지 않아요 — Actions 의 preview-web 으로 올려 주세요.');
        return;
      }
      await _apply(origin);
    } catch (e) {
      if (mounted) setState(() => _error = '불러오지 못했어요: $e');
    } finally {
      if (mounted) setState(() => _loading = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    const text = TextStyle(color: AppColors.narText);
    final current = ApiConfig.webViewHostOverride;
    return SafeArea(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.7),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 4),
              child: Text('PR 프리뷰', style: text.copyWith(fontSize: 18, fontWeight: FontWeight.w700)),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Text(
                current ?? '지금: 운영 웹 (${ApiConfig.webViewBuildHost})',
                style: const TextStyle(color: AppColors.narText2, fontSize: 12),
              ),
            ),
            if (current != null)
              ListTile(
                leading: const Icon(Icons.undo, color: AppColors.narGuideAccent),
                title: const Text('운영 웹으로 돌아가기', style: TextStyle(color: AppColors.narGuideAccent)),
                onTap: () => _apply(null),
              ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                child: Text(_error!, style: const TextStyle(color: AppColors.narTextRed, fontSize: 13)),
              ),
            Flexible(
              child: FutureBuilder<List<_Pr>>(
                future: _prs,
                builder: (context, snap) {
                  if (snap.connectionState != ConnectionState.done) {
                    return const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator()));
                  }
                  if (snap.hasError) {
                    return Padding(padding: const EdgeInsets.all(20), child: Text('PR 목록을 못 받았어요: ${snap.error}', style: text));
                  }
                  final prs = snap.data!;
                  if (prs.isEmpty) {
                    return const Padding(padding: EdgeInsets.all(20), child: Text('열린 PR 이 없어요.', style: text));
                  }
                  return ListView(
                    shrinkWrap: true,
                    children: [
                      for (final pr in prs)
                        ListTile(
                          title: Text('#${pr.number} ${pr.title}', style: text, maxLines: 2, overflow: TextOverflow.ellipsis),
                          subtitle: Text(
                            '${pr.author}${pr.draft ? ' · draft' : ''}',
                            style: const TextStyle(color: AppColors.narText2, fontSize: 12),
                          ),
                          trailing: _loading == pr.number
                              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                              : null,
                          onTap: _loading == null ? () => _pick(pr) : null,
                        ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
