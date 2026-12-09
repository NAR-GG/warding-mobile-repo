
# warding


[![License](https://img.shields.io/badge/license-All%20Rights%20Reserved-lightgrey.svg)](./LICENSE) [![Flutter](https://img.shields.io/badge/flutter-3.44.0-02569B?logo=flutter&logoColor=white)](./apps/mobile/.fvmrc) ![Platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey)



<img width="180" height="383" alt="화면 기록 2026-09-07 오후 2 15 04 (1) (1) (2) 2" src="https://github.com/user-attachments/assets/baeb8fe1-4341-49d8-b605-930b57d51989" />

warding는 LCK 등 e스포츠 팬을 위한 Flutter 기반 모바일 앱입니다. 경기 정보, 커뮤니티, 알림 등
팬 경험을 하나의 앱에 담기 위해 MVVM 아키텍처와 웹뷰 전환(Next.js 웹앱)을 기반으로 개발되고
있습니다.

이 앱은 다음으로 만들어졌습니다:
- 📱 Flutter 기반 크로스플랫폼 (iOS / Android)
- 🏗️ 네이티브 화면은 MVVM(ViewModel `ChangeNotifier` + View `ListenableBuilder`), 웹뷰 전환 화면은 상태를 웹에서 관리
- 🔐 카카오·네이버·구글·Apple 소셜 로그인
- 🔔 Firebase 푸시 알림 + 홈 화면 위젯(`home_widget`)
- 🌐 웹뷰 전환: 목록·상세·폼 화면을 Next.js 웹앱(`apps/web`)으로 그리고, 웹 배포는 스토어 심사 없이 즉시 나갑니다
- 🐞 Sentry 크래시·에러 모니터링

## 기술 스택

- **Flutter / Dart** - 크로스플랫폼 UI 프레임워크 (`sdk ^3.11.5`, `fvm`으로 `3.44.0` 고정)
- **ChangeNotifier + ListenableBuilder** - 상태 관리 (별도 상태관리 라이브러리 없이 Flutter 기본기 사용). 의존성 주입은 **get_it** (`apps/mobile/lib/app/di_container.dart`)
- **http** - REST API 통신
- **flutter_secure_storage / shared_preferences** - 로컬 저장 (토큰은 secure storage, 비민감 설정은 shared_preferences)
- **firebase_core + firebase_messaging + flutter_local_notifications** - 푸시 알림
- **kakao_flutter_sdk_user / flutter_naver_login / google_sign_in / sign_in_with_apple** - 소셜 로그인
- **sentry_flutter** - 크래시·에러 모니터링
- **home_widget** - iOS/Android 홈 화면 위젯
- **flutter_svg / cached_network_image** - 이미지 처리
- **Next.js (`apps/web`) + AWS EC2** - 웹뷰 화면. main 머지 시 Docker 이미지를 빌드해 EC2 에 블루/그린으로 자동 배포 (스토어 심사 불필요, [deploy/](./deploy/README.md))

## 시작하기

### 사전 요구사항

- Flutter 3.44.0 (`fvm use` 권장, `.fvmrc`에 고정되어 있음)

### 설치 및 실행

`.fvmrc`에 고정된 버전을 쓰려면 [fvm](https://fvm.app)을 먼저 설치합니다.

```bash
fvm install       # .fvmrc에 명시된 Flutter 3.44.0 설치
fvm use            # 현재 프로젝트에 적용
```

의존성 설치 후 실행합니다. **Flutter 명령은 `apps/mobile/` 에서** 돌립니다(루트에는 pubspec 이 없습니다).

```bash
cd apps/mobile
fvm flutter pub get
fvm flutter run          # 실행
fvm flutter test         # 테스트
fvm flutter analyze      # 정적 분석
```

웹(`apps/web`)은 레포 루트에서 `pnpm install` 후 `pnpm web:dev` 입니다. 명령 목록은 [CLAUDE.md](./CLAUDE.md) 를 참고하세요.

## 배포

| 대상 | 방식 |
|---|---|
| 웹(`apps/web`) | `main` 에 머지되면 `deploy-web` 이 EC2 에 무중단으로 자동 배포합니다. PR 단계에서 `ci-web-build`·`ci-web-e2e` 가 검증합니다. |
| 앱(스토어) | `release/<pubspec version>` annotated 태그를 push 하면 빌드 → TestFlight·Play 내부 테스트까지 자동입니다. 심사 제출은 사람이 Discord 버튼으로 합니다. |

자세한 절차와 태그 규칙은 [CLAUDE.md](./CLAUDE.md) 의 "릴리즈 / 배포" 섹션에 있습니다.

## 아키텍처

네이티브 화면은 **MVVM** 구조를 따릅니다. 상태와 로직은 ViewModel에 두고, UI는 View에 둡니다. ViewModel 은 온보딩·일정·커뮤니티 등 일부 기능에 있고, 웹뷰로 전환한 화면은 Dart ViewModel 없이 웹(`apps/web`)이 상태를 가집니다.

- **Model** (`domain/`, `data/`) - 데이터 모델 클래스와 데이터 소스(API)
- **ViewModel** (`presentation/viewmodels/`) - `ChangeNotifier`를 상속합니다. 화면 상태와 비즈니스 로직을
  담당하며 `notifyListeners()`로 변경을 통지합니다. `BuildContext`에 의존하지 않고, 화면 전환은
  콜백으로 View에 위임합니다.
- **View** (`presentation/screens/`) - UI만 담당합니다. `ListenableBuilder`로 ViewModel을 구독하고, 사용자
  이벤트는 ViewModel 메서드 호출로 위임합니다.

### 프로젝트 구조

레포는 `apps/` + `packages/` 모노레포이고, Flutter 는 `apps/mobile/` 에 있습니다.
앱 코드는 기능 단위(`apps/mobile/lib/features/{기능}/{data,domain,presentation}`)로
묶고, 공용 기술 코드는 `core/`, 앱 셸은 `app/` 에 둡니다.

```
apps/mobile/   Flutter 앱
apps/web/      웹뷰용 Next.js 앱
packages/      design-tokens · i18n · api-contract · ui · api (ui·api 는 웹 공용 TS 전용, 토큰·문구·API 경로는 생성물로 앱·웹 공유)
```

폴더 규칙의 전체는 [apps/mobile/CLAUDE.md](./apps/mobile/CLAUDE.md) 의 "폴더 구조" 를 참고하세요.

새 기능을 추가할 때 파일 위치·네이밍 규칙, 색상 토큰(`AppColors`) 사용 규칙, UI 비율
스케일(`scale`) 패턴은 같은 문서를, 웹 구조(FSD)는 [apps/web/CLAUDE.md](./apps/web/CLAUDE.md), 토큰·i18n 생성은 [packages/CLAUDE.md](./packages/CLAUDE.md) 를 참고하세요.

## 상태 관리 전략

1. **화면 상태**: 네이티브 화면은 `ChangeNotifier` 기반 ViewModel + `ListenableBuilder`(간단한 화면은 `StatefulWidget`), 웹뷰 화면은 웹에서 관리
2. **로컬 저장**: 토큰 등 민감 정보는 `flutter_secure_storage`, 그 외 설정은 `shared_preferences`
3. **폼**: 별도 라이브러리 없이 Flutter 기본 `Form`/`TextEditingController`

## 클라이언트 기본 설정

- `apps/mobile/lib/core/config/api_config.dart` - API base URL 등 환경 설정
- `apps/mobile/lib/core/config/secure_storage.dart` - 토큰 저장/조회 (Keychain 잠금 중 읽기 실패 등 함정이 있어
  민감하지 않은 값은 `shared_preferences`로 분리해 둡니다)
- `apps/mobile/lib/core/config/app_globals.dart` / `app_language.dart` - 전역 상태·언어 설정

## Contributing

협업 규칙(브랜치 전략, PR 컨벤션), API 스펙 갱신, 릴리즈 절차는
[CONTRIBUTING.md](./CONTRIBUTING.md), 아키텍처·폴더 규칙·색상 토큰은 영역별 `CLAUDE.md`(
[앱](./apps/mobile/CLAUDE.md) · [웹](./apps/web/CLAUDE.md) · [packages](./packages/CLAUDE.md))를
참고하세요.

## Contributors

<a href="https://github.com/NAR-GG/warding-mobile-repo/graphs/contributors">
  <img alt="warding 기여자 목록" src="https://contrib.rocks/image?repo=NAR-GG/warding-mobile-repo" />
</a>

## License

Copyright (c) 2026 NAR. All rights reserved. See [LICENSE](./LICENSE) for details.
