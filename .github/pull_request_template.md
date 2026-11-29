## 요약


## 관련 문서
- 기획: warding-docs `features/<slug>/spec.md` 링크 (있다면)
- Plan: `intent/<slug>/plan.md` (있다면)
- Spec: `intent/<slug>/spec.md` (있다면)

## 테스트 방법
앱(`apps/mobile/` 에서 실행)
- [ ] `fvm flutter analyze`
- [ ] `fvm flutter test`
- [ ] (UI 변경 시) 시뮬레이터에서 직접 확인

웹(`apps/web`·`packages/*` 를 고쳤다면, 레포 루트에서 실행). **웹은 main 머지 즉시 배포된다**
- [ ] `pnpm lint:fsd` · `pnpm typecheck` · `pnpm test` · `pnpm build`
- [ ] `pnpm e2e:web` (화면·브리지·API 호출을 바꿨다면)
- [ ] 브리지 메시지를 추가했다면 `kBridgeCapabilities` 에도 추가했다 (구버전 앱 폴백)

해당 없는 묶음은 지우지 말고 "없음"으로 남긴다.

## 스크린샷 (UI 변경 시)


## 체크리스트
- [ ] 색상은 `AppColors`만 참조했다 (하드코딩 없음)
- [ ] MVVM 규칙을 지켰다 (ViewModel엔 BuildContext 의존 없음)
- [ ] 새 화면/컴포넌트는 CLAUDE.md의 폴더 규칙 위치에 있다
- [ ] 디자인 토큰을 고쳤다면 `pnpm tokens:build` 후 생성물까지 커밋했다
