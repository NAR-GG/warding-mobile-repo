---
type: Feature
title: AI 광고 만들기
description: 선수 사진과 문구로 AI 가 광고 완성 이미지를 만들고 채팅으로 3회까지 고치는 BETA 기능.
tags: [ads, ai, web]
timestamp: 2026-12-18T00:00:00Z
---

# 상태

✅ 웹 화면·AI 서버 구현과 운영 배포 완료(2026-12-18, #498~#502). 두 레포의 `deploy` 워크플로우 성공과 `https://warding.kr/ad-ai/health` 200 응답까지 확인했다. BETA. iOS 웹뷰의 저장·공유 동작은 기기 확인 전이다.

# 구현됨

- 진입: 응원 광고 `/cheer-ad`(광고 배너·팝업이 여는 앞단) 하단의 'AI 광고 만들기'(BETA 뱃지, 주 버튼) → `/ads/draft`. 광고 안내 `/ad-guide` 에는 두지 않는다(2026-12-20 옮김). 응원 광고·광고 안내·AI 화면 모두 네이티브 하단 네비를 숨긴다(`data-hide-nav` → Stage A `navVisible`, 앱 출시 불필요). 광고 종류(팝업·스플래시·배너), 시안 4종(y2k·celestial·bubble·comic), 사진, 제목·날짜·추가 문구를 입력한다.
- AI 가 사람과 글자를 한 장에 그린 완성본을 내고, 사용자는 채팅으로 포스터당 3회까지 수정한다. 편집기(요소 이동·확대·회전)는 없다. 설계 근거는 [intent/ai-ad-draft](/intent/ai-ad-draft/intent.md).
- 화면은 `apps/web/src/_pages/ad-draft`(`config`·`lib`·`ui`), 진입 버튼은 `_pages/cheer-ad`. 결과는 광고 종류 크기로 잘라(JPEG) 저장 링크·공유 시트로 내려받는다. 공유는 이미지를 미리 만들어 두고 클릭 즉시 `navigator.share` 를 불러 iOS 웹뷰의 사용자 제스처 조건을 맞춘다. 입력 칸은 포커스 시 화면 가운데로 스크롤해 키보드에 가려지지 않게 한다.
- AI 서버는 별도 레포 `warding-ai-repo`(Node 22, `node:http`, Gemini 이미지 모델). API: `POST /api/ad-drafts` 생성, `POST /api/ad-drafts/:id/revisions` 수정, `GET /api/ad-drafts/:id` 결과 조회. 수정 횟수는 포스터 최초 id 를 뿌리로 묶어 세고, 병렬 수정은 `busy`, 4번째는 `revision_limit` 으로 막는다.
- 운영: 웹과 같은 EC2 의 `warding-ai` 컨테이너(512MB), nginx `/ad-ai/` → `127.0.0.1:4000`, 이미지는 ECR `warding-ai`, `warding-ai-repo` `main` 푸시가 GitHub Actions(OIDC)로 배포한다. 웹은 `Dockerfile.web` 의 `ARG NEXT_PUBLIC_AI_API_URL` 로 `/ad-ai` 를 받는다(`deploy-web.yml` 에서만 값을 준다. PR 프리뷰는 값이 없어 "준비 중").
- 비용 방어: IP 시간당 5건, 전체 하루 100건, 동시 3건(서버 환경 파일의 값으로 조정).
- 분석(Mixpanel): `ad_make_click`, `ad_draft_generate`·`_done`, `ad_draft_revise`(수정 요청 문구 `instruction`)·`_done`, `ad_draft_save`(다운로드 링크 클릭 또는 공유 완료). 앱 웹뷰에서만 잡히며 앱 출시 없이 웹만으로 반영된다. 수정 요청 문구(100자 이하)는 사용자가 개인정보를 적을 수 있어 앱의 분석 규칙(긴 글은 버림)과 다른 의도적 예외이고, 개인정보 처리방침과 맞는지 확인이 필요하다.

# 후속 작업

- **로그인 필수(웹 화면만).** `/ads/draft` 는 `warding_jwt` 쿠키가 없으면 로그인 안내만 보인다. AI 서버가 JWT 를 검증하고 한도를 사용자 단위로 바꾸는 작업이 남았다(현재 IP 기준이라 직접 호출은 막지 못한다).

- iOS 앱 웹뷰에서 '공유로 저장'·'이미지 저장' 확인. 안 되면 네이티브 이미지 저장 브리지.
- 실제 Gemini 로 수정 프롬프트 효과(글자 크기 변경, 얼굴 유지) 확인, 한국어 문구 품질.
- 한도·비용 정책 결정(IP 하루 1장 여부, `DAILY_LIMIT`). 작업 결과는 서버 메모리라 재시작하면 사라진다.
- 프로덕션 생성·수정 end-to-end e2e 는 없다(AI 서버 목이 필요).
