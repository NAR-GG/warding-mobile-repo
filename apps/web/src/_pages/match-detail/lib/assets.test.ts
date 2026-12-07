import test from 'node:test';
import assert from 'node:assert/strict';

import { championImage, DDRAGON_FALLBACK, laneAsset, laneKey } from './assets';

const V = '15.1.1';
const url = (k: string) => `https://ddragon.leagueoflegends.com/cdn/${V}/img/champion/${k}.png`;

test('폴백 버전 상수', () => {
  assert.equal(DDRAGON_FALLBACK, '15.13.1');
});

test('서버 URL 이 있으면 그대로 쓴다', () => {
  assert.equal(championImage('https://x/y.png', 'Ahri', V), 'https://x/y.png');
  assert.equal(championImage('https://x/y.png', null, V), 'https://x/y.png');
});

test('URL 이 빈 문자열이면 이름으로 만든다', () => {
  assert.equal(championImage('', 'Ahri', V), url('Ahri'));
});

test('URL·이름이 모두 없으면 null', () => {
  assert.equal(championImage(null, null, V), null);
  assert.equal(championImage(undefined, undefined, V), null);
  assert.equal(championImage(null, '', V), null);
});

test('공백·아포스트로피·점·앰퍼샌드를 지운다', () => {
  assert.equal(championImage(null, 'Miss Fortune', V), url('MissFortune'));
  assert.equal(championImage(null, 'Dr. Mundo', V), url('DrMundo'));
  assert.equal(championImage(null, 'Lee Sin', V), url('LeeSin'));
  assert.equal(championImage(null, 'Jarvan IV', V), url('JarvanIV'));
  assert.equal(championImage(null, 'Kai’Sa2', V), url('KaiSa2'));
});

test('예외 챔피언은 매핑표를 쓴다', () => {
  const cases: Record<string, string> = {
    "Kai'Sa": 'Kaisa',
    "Cho'Gath": 'Chogath',
    "Kha'Zix": 'Khazix',
    "Vel'Koz": 'Velkoz',
    "Bel'Veth": 'Belveth',
    "K'Sante": 'KSante',
    "Rek'Sai": 'RekSai',
    LeBlanc: 'Leblanc',
    Wukong: 'MonkeyKing',
    'Nunu & Willump': 'Nunu',
    'Renata Glasc': 'Renata',
  };
  for (const [name, key] of Object.entries(cases)) assert.equal(championImage(null, name, V), url(key), name);
});

test('지우고 나면 빈 키가 되는 이름은 null', () => {
  assert.equal(championImage(null, " '.&", V), null);
});

test('버전이 URL 에 들어간다', () => {
  assert.equal(
    championImage(null, 'Ahri', DDRAGON_FALLBACK),
    'https://ddragon.leagueoflegends.com/cdn/15.13.1/img/champion/Ahri.png',
  );
});

test('laneAsset: 포지션별 경로·대소문자·공백', () => {
  assert.equal(laneAsset('TOP'), '/lanes/top.svg');
  assert.equal(laneAsset(' top '), '/lanes/top.svg');
  for (const p of ['JUNGLE', 'jug']) assert.equal(laneAsset(p), '/lanes/jug.svg', p);
  for (const p of ['MID', 'middle']) assert.equal(laneAsset(p), '/lanes/mid.svg', p);
  for (const p of ['BOT', 'BOTTOM', 'adc']) assert.equal(laneAsset(p), '/lanes/bot.svg', p);
  for (const p of ['SUPPORT', 'utility', 'SUP']) assert.equal(laneAsset(p), '/lanes/sup.svg', p);
});

test('laneAsset: 모르면 null(한글·빈 값 포함)', () => {
  for (const p of ['', '탑', 'unknown', 'JNG']) assert.equal(laneAsset(p), null, p);
});

test('laneKey: role 별 번역 키', () => {
  assert.equal(laneKey('top'), 'laneTop');
  assert.equal(laneKey('JUNGLE'), 'laneJungle');
  assert.equal(laneKey('Mid'), 'laneMid');
  assert.equal(laneKey('MIDDLE'), 'laneMid');
  for (const r of ['BOTTOM', 'bot', 'ADC']) assert.equal(laneKey(r), 'laneBot', r);
  for (const r of ['SUPPORT', 'utility']) assert.equal(laneKey(r), 'laneSupport', r);
});

test('laneKey: 모르는 role 과 공백 낀 값은 null', () => {
  assert.equal(laneKey(''), null);
  assert.equal(laneKey('JUG'), null);
  assert.equal(laneKey(' TOP'), null);
});
