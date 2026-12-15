/**
 * 한국어 챔피언명 → 영어 챔피언명.
 *
 * Flutter `core/util/champion_name_map.dart` 의 복제다. 서버가 챔피언명을
 * 한국어로 주는데(`championName: "아칼리"`), Data Dragon 스플래시 URL 은
 * 영어 키를 쓴다.
 *
 * **코드 생성이 없으므로 Dart 쪽을 고치면 여기도 본다.** 신챔이 나오면
 * 양쪽 다 갱신해야 하고, 빠뜨리면 그 챔피언만 배경이 비어 보인다
 * (매핑에 없으면 원본을 그대로 돌려주고, 그 키로는 이미지가 없다).
 */
// Stryker disable all: 데이터 표(문자열 매핑)다 — 값 하나하나를 바꾼 변이는 표를 복붙한 테스트로만 죽어서 의미가 없다.
export const CHAMPION_KO_TO_EN: Record<string, string> = {
  "가렌": "Garen",
  "갈리오": "Galio",
  "갱플랭크": "Gangplank",
  "그라가스": "Gragas",
  "그레이브즈": "Graves",
  "그웬": "Gwen",
  "나르": "Gnar",
  "나미": "Nami",
  "나서스": "Nasus",
  "나피리": "Naafiri",
  "노틸러스": "Nautilus",
  "녹턴": "Nocturne",
  "누누와 윌럼프": "Nunu & Willump",
  "니달리": "Nidalee",
  "니코": "Neeko",
  "닐라": "Nilah",
  "다리우스": "Darius",
  "다이애나": "Diana",
  "드레이븐": "Draven",
  "라이즈": "Ryze",
  "라칸": "Rakan",
  "람머스": "Rammus",
  "럭스": "Lux",
  "럼블": "Rumble",
  "레나타 글라스크": "Renata Glasc",
  "레넥톤": "Renekton",
  "레오나": "Leona",
  "렉사이": "Rek'Sai",
  "렐": "Rell",
  "렝가": "Rengar",
  "로크": "Locke",
  "루시안": "Lucian",
  "룰루": "Lulu",
  "르블랑": "LeBlanc",
  "리 신": "Lee Sin",
  "리븐": "Riven",
  "리산드라": "Lissandra",
  "릴리아": "Lillia",
  "마스터 이": "Master Yi",
  "마오카이": "Maokai",
  "말자하": "Malzahar",
  "말파이트": "Malphite",
  "멜": "Mel",
  "모데카이저": "Mordekaiser",
  "모르가나": "Morgana",
  "문도 박사": "Dr. Mundo",
  "미스 포츈": "Miss Fortune",
  "밀리오": "Milio",
  "바드": "Bard",
  "바루스": "Varus",
  "바이": "Vi",
  "베이가": "Veigar",
  "베인": "Vayne",
  "벡스": "Vex",
  "벨베스": "Bel'Veth",
  "벨코즈": "Vel'Koz",
  "볼리베어": "Volibear",
  "브라움": "Braum",
  "브라이어": "Briar",
  "브랜드": "Brand",
  "블라디미르": "Vladimir",
  "블리츠크랭크": "Blitzcrank",
  "비에고": "Viego",
  "빅토르": "Viktor",
  "뽀삐": "Poppy",
  "사미라": "Samira",
  "사이온": "Sion",
  "사일러스": "Sylas",
  "샤코": "Shaco",
  "세나": "Senna",
  "세라핀": "Seraphine",
  "세주아니": "Sejuani",
  "세트": "Sett",
  "소나": "Sona",
  "소라카": "Soraka",
  "쉔": "Shen",
  "쉬바나": "Shyvana",
  "스몰더": "Smolder",
  "스웨인": "Swain",
  "스카너": "Skarner",
  "시비르": "Sivir",
  "신 짜오": "Xin Zhao",
  "신드라": "Syndra",
  "신지드": "Singed",
  "쓰레쉬": "Thresh",
  "아리": "Ahri",
  "아무무": "Amumu",
  "아우렐리온 솔": "Aurelion Sol",
  "아이번": "Ivern",
  "아지르": "Azir",
  "아칼리": "Akali",
  "아크샨": "Akshan",
  "아트록스": "Aatrox",
  "아펠리오스": "Aphelios",
  "알리스타": "Alistar",
  "암베사": "Ambessa",
  "애니": "Annie",
  "애니비아": "Anivia",
  "애쉬": "Ashe",
  "야스오": "Yasuo",
  "에코": "Ekko",
  "엘리스": "Elise",
  "오공": "Wukong",
  "오로라": "Aurora",
  "오른": "Ornn",
  "오리아나": "Orianna",
  "올라프": "Olaf",
  "요네": "Yone",
  "요릭": "Yorick",
  "우디르": "Udyr",
  "우르곳": "Urgot",
  "워윅": "Warwick",
  "유나라": "Yunara",
  "유미": "Yuumi",
  "이렐리아": "Irelia",
  "이블린": "Evelynn",
  "이즈리얼": "Ezreal",
  "일라오이": "Illaoi",
  "자르반 4세": "Jarvan IV",
  "자야": "Xayah",
  "자이라": "Zyra",
  "자크": "Zac",
  "자헨": "Zaahen",
  "잔나": "Janna",
  "잭스": "Jax",
  "제드": "Zed",
  "제라스": "Xerath",
  "제리": "Zeri",
  "제이스": "Jayce",
  "조이": "Zoe",
  "직스": "Ziggs",
  "진": "Jhin",
  "질리언": "Zilean",
  "징크스": "Jinx",
  "초가스": "Cho'Gath",
  "카르마": "Karma",
  "카밀": "Camille",
  "카사딘": "Kassadin",
  "카서스": "Karthus",
  "카시오페아": "Cassiopeia",
  "카이사": "Kai'Sa",
  "카직스": "Kha'Zix",
  "카타리나": "Katarina",
  "칼리스타": "Kalista",
  "케넨": "Kennen",
  "케이틀린": "Caitlyn",
  "케인": "Kayn",
  "케일": "Kayle",
  "코그모": "Kog'Maw",
  "코르키": "Corki",
  "퀸": "Quinn",
  "크산테": "K'Sante",
  "클레드": "Kled",
  "키아나": "Qiyana",
  "킨드레드": "Kindred",
  "타릭": "Taric",
  "탈론": "Talon",
  "탈리야": "Taliyah",
  "탐 켄치": "Tahm Kench",
  "트런들": "Trundle",
  "트리스타나": "Tristana",
  "트린다미어": "Tryndamere",
  "트위스티드 페이트": "Twisted Fate",
  "트위치": "Twitch",
  "티모": "Teemo",
  "파이크": "Pyke",
  "판테온": "Pantheon",
  "피들스틱": "Fiddlesticks",
  "피오라": "Fiora",
  "피즈": "Fizz",
  "하이머딩거": "Heimerdinger",
  "헤카림": "Hecarim",
  "흐웨이": "Hwei",
};

/**
 * Data Dragon 파일명 키의 예외.
 *
 * 기본 규칙(공백·아포스트로피·점 제거)으로 안 맞는 것들이다 —
 * Dart `ChampionImage._keyExceptions` 와 같은 표다.
 */
const KEY_EXCEPTIONS: Record<string, string> = {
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

/** 한국어·영어 어느 쪽이든 받아 영어명으로. 모르면 원본 그대로. */
// Stryker restore all
export function championToEn(name: string): string {
  return CHAMPION_KO_TO_EN[name] ?? name;
}

/** 한국어·영어 이름 → Data Dragon 파일명 키(`Kai'Sa`→`Kaisa`). 못 만들면 null. */
function ddragonKeyOf(championName: string): string | null {
  if (championName === '') return null;
  const en = championToEn(championName);
  const key = KEY_EXCEPTIONS[en] ?? en.replace(/[ '\u2019.&]/g, '');
  return key === '' ? null : key;
}

/**
 * 챔피언 스플래시 아트 URL(가로 1215×717) — Dart `championSplashUrl` 과 같은 주소를 만든다.
 *
 * **스플래시에는 다른 챔피언이 함께 나오는 것이 있다.** 자야·라칸 기본 스플래시는 같은 그림이고
 * 라칸이 가운데, 자야가 오른쪽이다 — 가운데 기준으로 자르면 자야를 해도 라칸이 보인다.
 * 한 챔피언만 보여야 하는 배경(솔랭 카드)은 {@link championLoadingUrl} 을 쓴다.
 *
 * 모르는 이름이면 null 이고, 호출부는 배경 없이 그린다.
 */
export function championSplashUrl(championName: string): string | null {
  const key = ddragonKeyOf(championName);
  return key === null ? null : `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${key}_0.jpg`;
}

/**
 * 챔피언 로딩 화면 아트 URL(세로 308×560, 챔피언 단독).
 *
 * 솔랭 배경용이다. 스플래시({@link championSplashUrl})는 자야·라칸처럼 다른 챔피언이 같이
 * 그려진 그림이 있어, 가운데를 잘라 쓰면 엉뚱한 챔피언이 보인다(자야 솔랭에 라칸 배경).
 * 로딩 아트는 챔피언 한 명만 그려져 있다. 경로에 버전이 없어 패치와 무관하다.
 *
 * 모르는 이름이면 null 이고, 호출부는 서버 이미지나 빈 배경으로 그린다.
 */
export function championLoadingUrl(championName: string): string | null {
  const key = ddragonKeyOf(championName);
  return key === null ? null : `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${key}_0.jpg`;
}

/** Data Dragon 아이콘 버전(Dart `ChampionImage.fallbackDdragonVersion`). 웹은 최신 버전을 조회하지 않는다. */
const DDRAGON_ICON_VERSION = '15.13.1';

/**
 * 챔피언 아이콘 URL — Dart `ChampionImage.resolve(server, championToEn(name))`.
 * 서버 URL 이 있으면 그대로, 없으면 Data Dragon 아이콘. 이름도 없으면 null.
 */
export function championIconUrl(serverUrl: string | null, championName: string): string | null {
  if (serverUrl !== null && serverUrl !== '') return serverUrl;
  if (championName === '') return null;
  const en = championToEn(championName);
  const key = KEY_EXCEPTIONS[en] ?? en.replace(/[ '’.&]/g, '');
  return key === '' ? null : `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_ICON_VERSION}/img/champion/${key}.png`;
}
