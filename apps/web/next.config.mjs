import { fileURLToPath } from 'node:url';
import createNextIntlPlugin from 'next-intl/plugin';

// 로케일은 쿠키(`warding_lang`)에서 읽는다 — URL 접두어 없는 구성이다.
const withNextIntl = createNextIntlPlugin('../../packages/i18n/src/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // dev 서버의 'N / 1 Issue' 배지가 웹뷰 화면(댓글 입력창·목록 하단)을 가린다 — 끈다.
  devIndicators: false,

  output: 'standalone',
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),

  // 빌드 산출물 폴더. 기본은 `.next` 다. **dev 서버가 떠 있는 동안 같은 폴더로 `next build`
  // 를 돌리면 dev 캐시가 깨져** `__webpack_modules__[moduleId] is not a function` 500 이
  // 난다 — 검증용 빌드는 `NEXT_DIST_DIR=.next-check pnpm build` 로 따로 돌린다.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',

  // 웹뷰에서 쓰는 페이지라 이미지 최적화 라우트를 거치지 않는다 — 서버 왕복이
  // 한 번 더 생기고, 이미지는 이미 CDN 에 있다.
  images: { unoptimized: true },

  // `warding-ui` 는 빌드 산출물 없이 소스(.tsx)를 그대로 내보낸다. 번들러를
  // 패키지마다 두면 토큰 변경 → UI 빌드 → 웹 빌드로 단계가 늘고, 그 중간
  // 산출물을 캐시 앵커로 또 관리해야 한다(토큰 쪽에서 겪은 문제다).
  // Next 가 직접 컴파일하게 두는 편이 단계가 하나 적다.
  transpilePackages: ['warding-ui', 'warding-i18n', 'warding-api', 'warding-api-contract'],
};
export default withNextIntl(nextConfig);
