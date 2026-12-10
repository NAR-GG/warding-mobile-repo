import './ad-info.css';

import { fetchNoticeBySlug } from 'warding-api/server';

const SAMPLES = [
  {
    name: '스플래시',
    src: 'https://res.cloudinary.com/dvvurdffw/image/upload/f_webp,q_auto,w_750,c_limit/v1791910948/notices/ea9e3558-2073-48d9-b59d-edb73ea30d4b.png',
  },
  {
    name: '배너',
    src: 'https://res.cloudinary.com/dvvurdffw/image/upload/f_webp,q_auto,w_750,c_limit/v1791910959/notices/4663f1dd-8c9c-4dd5-98f0-ae76e6d85d8c.png',
  },
  {
    name: '팝업',
    src: 'https://res.cloudinary.com/dvvurdffw/image/upload/f_webp,q_auto,w_750,c_limit/v1791910985/notices/500807ca-6e4d-4a84-89e7-2edb870f0566.png',
  },
];

const PRODUCTS = [
  {
    name: '배너',
    where: '홈, 경기 리스트, 경기 상세(픽과 스탯 사이)에 노출돼요.',
    price: '10,000원',
    list: '20,000원',
    spec: '가로형 3.2:1 · 960×300px',
  },
  {
    name: '팝업',
    where: '홈에 들어올 때마다 화면 가운데에 떠요. 사용자가 "오늘 하루 보지 않기"를 누르면 그날은 다시 뜨지 않아요.',
    price: '20,000원',
    list: '40,000원',
    spec: '세로형 3:4 · 1080×1440px',
  },
  {
    name: '스플래시',
    where: '앱을 켤 때 보이는 로고 화면 하단에 카드로 노출돼요.',
    price: '30,000원',
    list: '60,000원',
    spec: '가로형 3:2 · 1080×720px',
  },
];

const STEPS = [
  ['신청서 작성', '광고 신청하기에서 신청서를 작성하고 광고 이미지를 올려 주세요.'],
  ['검토 및 입금 안내', '접수 후 영업일 기준 2~3일 내에 입력하신 이메일로 검토 결과와 입금 안내를 보내드려요.'],
  ['노출 시작', '입금이 확인되면 신청하신 날짜부터 노출돼요.'],
];

const IMAGE_RULES = [
  'JPG, PNG · 되도록 1MB 이하 (파일당 최대 10MB)',
  '모서리가 둥글게 잘려요. 글자와 로고는 가장자리에서 40px 안쪽에 넣어 주세요.',
  '광고에는 오른쪽 위에 AD 표시가 자동으로 붙어요. 그 자리는 비워 주세요.',
  '팝업은 이미지가 팝업을 가득 채우고, "오늘 하루 보지 않기·닫기" 버튼은 이미지 아래에 따로 붙어요.',
];

const REJECTS = ['규격에 맞지 않는 이미지', '불법·선정·혐오 등 부적절한 내용', '경쟁 서비스를 직접 홍보하는 내용'];

export async function AdInfoPage() {
  const result = await fetchNoticeBySlug('ad-guide', { revalidate: 300 });
  const applyUrl = result.ok ? result.value.actionUrl : null;

  return (
    <main className="ai">
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
      />

      <header className="ai-head">
        <a href="/">
          <img src="/landing/warding.svg" alt="Warding" height={22} />
        </a>
        {applyUrl ? (
          <a className="ai-head__cta" href={applyUrl} target="_blank" rel="noreferrer noopener">
            광고 신청하기
          </a>
        ) : null}
      </header>

      <section className="ai-hero">
        <span className="ai-tag">광고 안내</span>
        <h1>
          와딩에서
          <br />
          응원하는 팬들을 만나세요
        </h1>
        <p>
          와딩은 LCK·월즈 등 e스포츠 경기 일정과 기록을
          <br />
          한눈에 보는 앱이에요.
        </p>
        {applyUrl ? (
          <a className="ai-btn" href={applyUrl} target="_blank" rel="noreferrer noopener">
            광고 신청하기
          </a>
        ) : (
          <p className="ai-unavailable">신청서를 불러오지 못했어요. 잠시 후 페이지를 새로고침해 주세요.</p>
        )}
      </section>

      <section className="ai-sec">
        <h2>광고 종류와 가격</h2>
        <p className="ai-sub">하루(00시~24시) 기준이며, 오픈 기념 50% 할인가예요. 운영 상황에 따라 바뀔 수 있어요.</p>
        <div className="ai-cards">
          {PRODUCTS.map((p) => (
            <article key={p.name} className="ai-card">
              <h3>{p.name}</h3>
              <p className="ai-card__where">{p.where}</p>
              <p className="ai-card__price">
                <s>{p.list}</s>
                <strong>{p.price}</strong>
              </p>
              <p className="ai-card__spec">{p.spec}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ai-sec ai-sec--gray">
        <h2>이렇게 노출돼요</h2>
        <p className="ai-sub">광고가 앱 화면 어디에 들어가는지 보여주는 예시예요.</p>
        <div className="ai-shots">
          {SAMPLES.map((s) => (
            <figure key={s.name}>
              <img src={s.src} alt={`${s.name} 광고 예시`} loading="lazy" decoding="async" />
              <figcaption>{s.name}</figcaption>
            </figure>
          ))}
        </div>
        <p className="ai-sub">신청한 날에는 해당 광고만 보장해서 보여드려요.</p>
      </section>

      <section className="ai-sec">
        <h2>신청 방법</h2>
        <ol className="ai-steps">
          {STEPS.map(([title, body], i) => (
            <li key={title}>
              <span className="ai-steps__no">{i + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ai-sec ai-sec--gray">
        <h2>이미지 규격</h2>
        <ul className="ai-list">
          {IMAGE_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="ai-sec">
        <h2>반려될 수 있는 경우</h2>
        <ul className="ai-list">
          {REJECTS.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="ai-sub">반려되면 사유와 함께 안내해 드려요.</p>
      </section>

      <section className="ai-cta">
        <h2>지금 광고를 신청해 보세요</h2>
        {applyUrl ? (
          <a className="ai-btn ai-btn--inv" href={applyUrl} target="_blank" rel="noreferrer noopener">
            광고 신청하기
          </a>
        ) : null}
        <p>© Warding</p>
      </section>
    </main>
  );
}
