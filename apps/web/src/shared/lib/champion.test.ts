import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHAMPION_KO_TO_EN,
  championBackground,
  championIconUrl,
  championLoadingUrl,
  championSplashUrl,
  championToEn,
  SPLASH_SHARED_CHAMPIONS,
} from './champion';

/**
 * 챔피언명 매핑 회귀 테스트.
 *
 * **Dart `champion_name_map.dart` 의 복제라 수가 어긋나면 안 된다.** 신챔이
 * 나왔는데 한쪽만 갱신하면 그 챔피언의 스플래시 배경이 비어 보이는데,
 * 타입 체크로는 안 잡힌다.
 */

test('Dart 와 같은 항목 수다 (173)', () => {
  assert.equal(Object.keys(CHAMPION_KO_TO_EN).length, 173);
});

test('아포스트로피 챔피언이 빠지지 않았다', () => {
  // 옮길 때 실제로 8개를 놓쳤던 자리다 — Dart 가 값에 "..." 를 쓴다.
  assert.equal(championToEn('카이사'), "Kai'Sa");
  assert.equal(championToEn('렉사이'), "Rek'Sai");
  assert.equal(championToEn('코그모'), "Kog'Maw");
  assert.equal(championToEn('크산테'), "K'Sante");
});

test('모르는 이름은 원본 그대로', () => {
  assert.equal(championToEn('없는챔프'), '없는챔프');
});

test('스플래시 URL 을 만든다', () => {
  assert.equal(
    championSplashUrl('아칼리'),
    'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Akali_0.jpg',
  );
});

test('파일명 예외를 따른다', () => {
  // 기본 규칙(공백·아포스트로피 제거)으로는 안 맞는 것들.
  const url = (ko: string) => championSplashUrl(ko)?.split('/').pop();
  assert.equal(url('카이사'), 'Kaisa_0.jpg');
  assert.equal(url('누누와 윌럼프'), 'Nunu_0.jpg');
  assert.equal(url('오공'), 'MonkeyKing_0.jpg');
  assert.equal(url('르블랑'), 'Leblanc_0.jpg');
  assert.equal(url('레나타 글라스크'), 'Renata_0.jpg');
});

test('공백이 든 이름은 공백을 뺀 키다', () => {
  const url = (ko: string) => championSplashUrl(ko)?.split('/').pop();
  assert.equal(url('리 신'), 'LeeSin_0.jpg');
  assert.equal(url('미스 포츈'), 'MissFortune_0.jpg');
});

test('빈 이름이면 null', () => {
  assert.equal(championSplashUrl(''), null);
});

// ── 뮤테이션 테스트에서 살아남은 분기: 함수부 경계(steiger shared/lib 모듈 수 상한 때문에 이 파일에 둔다) ──
const SPLASH = 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/';

test('championToEn: 한국어는 영어로, 모르는 이름은 원본 그대로', () => {
  assert.equal(championToEn('아칼리'), 'Akali');
  assert.equal(championToEn('Akali'), 'Akali');
  assert.equal(championToEn('없는챔프'), '없는챔프');
});

test('championSplashUrl: 빈 이름은 null, 예외 표·공백/기호 제거 규칙', () => {
  assert.equal(championSplashUrl(''), null);
  assert.equal(championSplashUrl('아칼리'), `${SPLASH}Akali_0.jpg`);
  assert.equal(championSplashUrl('카이사'), `${SPLASH}Kaisa_0.jpg`);
  assert.equal(championSplashUrl('Wukong'), `${SPLASH}MonkeyKing_0.jpg`);
  assert.equal(championSplashUrl('LeBlanc'), `${SPLASH}Leblanc_0.jpg`);
  assert.equal(championSplashUrl('누누와 윌럼프'), `${SPLASH}Nunu_0.jpg`);
  assert.equal(championSplashUrl("Dr. Mundo"), `${SPLASH}DrMundo_0.jpg`);
  assert.equal(championSplashUrl("Foo’Bar & Baz"), `${SPLASH}FooBarBaz_0.jpg`);
  assert.equal(championSplashUrl(' '), null); // 제거하면 빈 키
  assert.equal(championSplashUrl("..'"), null);
});

const LOADING = 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/';

test('championLoadingUrl: 세로 로딩 아트 — 자야·라칸은 각자 자기 그림, 키 규칙은 스플래시와 같다', () => {
  // 가로 스플래시는 자야·라칸이 같은 그림이라 솔랭 배경에 다른 챔피언이 보였다.
  assert.equal(championLoadingUrl('자야'), `${LOADING}Xayah_0.jpg`);
  assert.equal(championLoadingUrl('라칸'), `${LOADING}Rakan_0.jpg`);
  assert.equal(championLoadingUrl('카이사'), `${LOADING}Kaisa_0.jpg`);
  assert.equal(championLoadingUrl('Wukong'), `${LOADING}MonkeyKing_0.jpg`);
  assert.equal(championLoadingUrl('리 신'), `${LOADING}LeeSin_0.jpg`);
  assert.equal(championLoadingUrl(''), null);
  assert.equal(championLoadingUrl(' '), null);
});

test('championBackground: 기본은 가로 스플래시, 자야·라칸만 세로 로딩 아트', () => {
  const D = 'https://ddragon.leagueoflegends.com/cdn/img/champion/';
  // 이즈리얼 등 대부분은 가로 스플래시 — 세로로 바꾸면 얼굴만 크게 확대된다.
  assert.deepEqual(championBackground('이즈리얼'), { url: `${D}splash/Ezreal_0.jpg`, portrait: false });
  assert.deepEqual(championBackground('카이사'), { url: `${D}splash/Kaisa_0.jpg`, portrait: false });
  // 자야·라칸 기본 스플래시는 같은 그림이라 다른 챔피언이 보인다 — 세로 아트로.
  assert.deepEqual(championBackground('자야'), { url: `${D}loading/Xayah_0.jpg`, portrait: true });
  assert.deepEqual(championBackground('Rakan'), { url: `${D}loading/Rakan_0.jpg`, portrait: true });
  assert.equal(championBackground(''), null);
  assert.equal(championBackground(' '), null);
});

test('SPLASH_SHARED_CHAMPIONS 는 Data Dragon 키로 적는다(표시명·한국어 아님)', () => {
  for (const key of SPLASH_SHARED_CHAMPIONS) assert.match(key, /^[A-Za-z]+$/);
});

test('championIconUrl: 서버 URL 우선(빈 문자열·null 은 건너뛴다), 이름이 없으면 null', () => {
  assert.equal(championIconUrl('https://s/x.png', '아칼리'), 'https://s/x.png');
  assert.equal(championIconUrl('https://s/x.png', ''), 'https://s/x.png');
  assert.equal(championIconUrl(null, ''), null);
  assert.equal(championIconUrl('', ''), null);
  const v = '15.13.1';
  assert.equal(championIconUrl(null, '아칼리'), `https://ddragon.leagueoflegends.com/cdn/${v}/img/champion/Akali.png`);
  assert.equal(championIconUrl('', '카이사'), `https://ddragon.leagueoflegends.com/cdn/${v}/img/champion/Kaisa.png`);
  assert.equal(championIconUrl(null, "Dr. Mundo"), `https://ddragon.leagueoflegends.com/cdn/${v}/img/champion/DrMundo.png`);
  assert.equal(championIconUrl(null, ' '), null);
  assert.equal(championIconUrl(null, "Foo’Bar"), `https://ddragon.leagueoflegends.com/cdn/${v}/img/champion/FooBar.png`);
});
