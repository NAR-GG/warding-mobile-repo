# 웹 배포 (EC2 블루/그린)

`apps/web` 을 EC2 한 대에서 무중단으로 배포한다. `main` 머지 → `deploy-web.yml` → ECR 푸시 → SSM 으로
EC2 에서 `deploy-web.sh` 실행.

## 구조와 선정 근거

```
인터넷 → nginx(80/443, 호스트) → upstream warding_web → 127.0.0.1:3101 (blue) 또는 :3102 (green)
```

- **블루/그린 두 컨테이너 + nginx upstream 교체.** 새 컨테이너를 옆 포트에 띄워 `/api/health` 가
  통과한 뒤에만 nginx 를 `reload` 한다. `reload` 는 기존 워커가 진행 중 요청을 끝낸 뒤 내려가므로 끊김이 없다.
  실패하면 구 컨테이너가 그대로 서빙한다.
- **구 컨테이너는 바로 멈추지 않고 nginx `backup` upstream 으로 남긴다.** 앱을 열어 둔 사용자의 화면은 옛 버전이라 옛 해시의 JS 파일(`/_next/static/…`)을
  요청하는데, 구 컨테이너를 바로 내리면 새 컨테이너가 404 를 줘서 "페이지 로드 실패"가 난다. `location /_next/static/` 이 404 를 받으면 `proxy_next_upstream http_404` 로
  다른 upstream(구 컨테이너)에 한 번 더 묻는다. 구 컨테이너는 다음 배포에서 그 이름을 다시 쓸 때 지워진다(컨테이너 하나, 약 80MB 가 더 상주).
- **이미지는 `turbo prune warding-web --docker` 로 만든다.** 웹과 그 의존 패키지(`packages/*`)만 추려 설치·빌드하므로 Flutter·discord-bridge 쪽 의존성을 받지 않고, 패키지가 늘어도 Dockerfile 의 `COPY` 줄을 고치지 않는다. turbo 버전은 `pnpm-lock.yaml` 의 버전(2.11.11)에 맞춰 Dockerfile 에 고정했으니 루트의 turbo 를 올리면 같이 올린다.
- **SSM 으로 배포한다(SSH 아님).** 22번 포트를 열지 않고, 키 파일을 GitHub 에 두지 않는다. 인증은 GitHub OIDC 역할이다.
- **ECR 을 쓴다.** EC2 인스턴스 프로파일로 pull 하므로 레지스트리 토큰을 따로 관리하지 않는다.
- **한계:** 서버가 한 대라 배포 중 무중단일 뿐 **인스턴스 장애에는 무방비**다. 가용성이 필요해지면 ALB + 인스턴스 2대
  또는 ECS Fargate 로 올린다(컨테이너 이미지·헬스체크는 그대로 쓴다).

## 실제 구성 (2026-12-08 생성)

서울 리전(`ap-northeast-2`), 도메인 `warding.kr`. 리소스 이름: ECR `warding-web`, 보안그룹 `warding-web-sg`, EC2 `warding-web`(`t3.small`, Ubuntu 24.04, gp3 20GB, IMDSv2 필수), Elastic IP `warding-web-eip`, 인스턴스 역할 `warding-web-ec2`, 배포 역할 `warding-web-deploy`(GitHub OIDC, `main` 한정). EC2 초기 설정(docker·nginx·aws CLI·certbot, nginx 설정)은 user-data 로 끝나 있다.

## 처음 한 번 할 일 (사람이 한다)

**AWS**
1. ECR 리포지토리를 만든다.
2. EC2(Ubuntu)를 만든다. 보안그룹은 80·443 만 연다. 인스턴스 프로파일에 `AmazonSSMManagedInstanceCore` 와
   ECR 읽기(`AmazonEC2ContainerRegistryReadOnly`)를 붙인다.
3. GitHub OIDC 공급자와 배포용 IAM 역할을 만든다. 신뢰 정책은 이 레포의 `main` 브랜치로 제한한다.
   권한은 ECR 푸시, `ssm:SendCommand`(해당 인스턴스·`AWS-RunShellScript`), `ssm:GetCommandInvocation` 만 준다.

**EC2**
1. `docker`, `nginx`, `aws` CLI v2, `certbot` 을 설치한다.
2. 환경변수 파일 `/etc/warding/web.env` 를 만든다(`KEY=value` 형식, 권한 600). 코드에서 확인된 것은
   `WARDING_API_HOST` 하나이고, 기본값이 운영 API 다.
3. nginx 설정을 둔다.
   ```
   echo 'upstream warding_web { server 127.0.0.1:3101; }' | sudo tee /etc/nginx/conf.d/warding-upstream.conf
   sudo cp deploy/nginx-warding.conf /etc/nginx/conf.d/warding-web.conf
   ```
   `WEB_DOMAIN` 을 실제 도메인으로 바꾼 뒤 `sudo nginx -t && sudo nginx -s reload`, 이어서
   `sudo certbot --nginx -d <도메인>` 으로 HTTPS 를 붙인다. 웹뷰 쿠키 인증은 HTTPS 가 필수다.
   `www.warding.kr` 은 `warding.kr` 로 301 리다이렉트한다. 인증서에 `www` 가 없으면 HTTPS 접속이 인증서 오류로 끊기므로
   `sudo certbot --nginx --expand -d warding.kr -d www.warding.kr` 로 같이 발급한다.

**GitHub (Settings → Secrets and variables → Actions)**

| 종류 | 이름 | 값 |
|---|---|---|
| Secret | `AWS_DEPLOY_ROLE_ARN` | 위 3번의 역할 ARN |
| Variable | `AWS_REGION` | 리전 |
| Variable | `ECR_REPOSITORY` | ECR 리포지토리 이름 |
| Variable | `EC2_INSTANCE_ID` | `i-` 로 시작하는 인스턴스 ID |
| Variable | `SENTRY_WEB_DSN` | (선택) 웹 전용 Sentry 프로젝트의 DSN. 비우면 웹 오류·성능 수집이 꺼진다. 빌드 시점에 번들에 박히므로 바꾸면 다시 배포해야 한다 |

## 배포·롤백

- 배포: `apps/web/**`·`packages/**` 등을 바꾼 PR 이 `main` 에 머지되면 자동이다. 수동 실행은 Actions 탭의
  `deploy-web` → `Run workflow`.
- 롤백: 같은 워크플로우를 `image_tag` 에 **이전 커밋 SHA** 를 넣어 실행한다. 빌드 없이 그 이미지를 블루/그린으로 올린다.
  ECR 에 남아 있는 태그만 된다(수명 주기 정책으로 지우지 않게 주의).
- 배포 실패 시 Actions 로그에 컨테이너 로그 마지막 50줄이 나오고, 구 컨테이너는 그대로 서빙한다.

## PR 프리뷰 (`preview-web`)

팀원이 PR 웹 화면을 앱 웹뷰(알파 빌드의 "PR" 버튼)에서 보게 하는 경로다. 2026-12-14 에 Vercel `warding-web` 을 종료하면서 EC2 로 옮겼다.

- Actions 의 `preview-web` → `Run workflow` 에 PR 번호를 넣는다. 그 PR 커밋을 빌드해 ECR 에 `preview-<sha>` 로 올리고, EC2 에서 컨테이너 `warding-web-preview`(127.0.0.1:3200)로 띄운 뒤 GitHub 배포 기록(환경 `preview`, 주소 `https://preview.warding.kr`)을 남긴다. 앱은 그 기록을 읽어 PR 과 프리뷰 커밋이 같을 때만 주소를 바꾼다.
- **프리뷰는 한 번에 한 PR 만 올라간다.** 다른 PR 을 올리면 앞의 것이 내려간다.
- 프리뷰도 `/etc/warding/web.env` 를 그대로 써서 **운영 API·데이터**에 붙는다. 프리뷰에서 쓰기를 하면 실제 데이터가 바뀐다. 포크 PR 은 올리지 않는다(워크플로우가 막는다).
- 배포 스크립트는 PR 이 아니라 실행한 브랜치(`main`)의 것을 쓴다 — PR 이 EC2 에서 도는 스크립트를 바꾸지 못하게 하려는 것이다. 이미지 빌드는 AWS 자격을 설정하기 전에 한다.
- **접근은 비밀 쿠키(`warding_preview`)가 있는 요청만 통과한다.** nginx 가 쿠키 값을 `/etc/nginx/warding-preview-token.conf`(서버에만 있고 레포에는 없다)와 비교해 없으면 403 을 준다. 알파 빌드(`PREVIEW_MENU`)가 시작할 때 프리뷰 주소의 호스트에 그 쿠키를 심고, 값은 GitHub Secret `PREVIEW_TOKEN` 을 `--dart-define` 으로 받는다. 그래서 일반 브라우저와 스토어 앱으로는 프리뷰가 열리지 않는다. 한계: 값이 TestFlight 내부 테스터의 앱 바이너리에 들어 있고, 바꾸려면 Secret·서버 파일·알파 빌드를 다 바꿔야 한다.
- 한계: 서버 한 대(`t3.small`)에서 운영과 프리뷰가 같이 돈다. 메모리가 부족하면 프리뷰가 운영에 영향을 줄 수 있어 `docker stats` 로 확인한다.

**한 번만 하는 설정(사람이 한다)**

1. DNS(Route 53 `warding.kr` 영역)에 `preview.warding.kr` A 레코드를 EC2 Elastic IP 로 만든다.
2. 접근 토큰을 만든다. 값을 화면에 찍지 않도록 한 번에 처리한다.
   - 로컬: `t=$(openssl rand -hex 32); printf %s "$t" | gh secret set PREVIEW_TOKEN` (같은 `$t` 로 아래 서버 파일도 만든다).
   - EC2(`/etc/nginx/warding-preview-token.conf`, 권한 600): `map_hash_bucket_size 128;` 한 줄 뒤에 `map $cookie_warding_preview $preview_ok { default 0; "<토큰>" 1; }` (64자 토큰은 기본 버킷 크기 64 를 넘어 `nginx -t` 가 실패한다). **파일이 없으면 다음 단계의 `nginx -t` 가 실패한다.**
3. EC2 에서 `deploy/nginx-preview.conf` 를 `/etc/nginx/conf.d/` 에 복사하고 `sudo nginx -t && sudo nginx -s reload`, 이어서 `sudo certbot --nginx -d preview.warding.kr` 로 HTTPS 를 붙인다.
4. `preview-web.yml` 은 `main` 에 머지된 뒤부터 Actions 에서 실행된다. 배포 역할이 `main` 한정이라 다른 브랜치에서 실행하면 AWS 인증이 실패할 수 있다(미확인 — 첫 실행에서 확인한다).

## 알아 둘 점

- 헬스체크는 `apps/web/app/api/health/route.ts` 다. 서버가 요청을 받는지만 보고 백엔드 API 상태는 보지 않는다 —
  백엔드 장애 때문에 배포가 막히지 않게 하려는 의도다.
- 서버 시간대는 컨테이너 기본(UTC)이다. 날짜 표기는 쿠키의 기기 오프셋을 따르므로 서버 시간대에 의존하지 않는다.
- `tools/discord-bridge` 는 이 경로가 아니라 Vercel 에서 돈다(별도 운영).
