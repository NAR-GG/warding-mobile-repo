import { MOCK, expect, test, type Api } from '../support/test';

/**
 * 선수 페이지 위키 탭 — **실제 API**(`GET/PUT .../wiki`, `POST .../info-requests`, `GET .../wiki/revisions[/id]`)에
 * 연결돼 있다. 목 서버(`mock-api/wiki.mjs`)는 스펙대로 만든 합성 응답이다(실서버는 위키·이력이 비어 있다).
 * 쓰기 본문을 단언하고, **이력 신고만은 서버 API 가 없어 요청이 0건**인 것을 단언한다.
 */
const URL = '/player/339?tab=wiki';

const patchWiki = (patch: object) =>
  fetch(`${MOCK}/__e2e/wiki`, { method: 'POST', body: JSON.stringify(patch) });

/** 위키·신청으로 나간 쓰기만. */
const wikiWrites = async (api: Api) =>
  (await api.requests()).filter((r) => /\/players\/339\/(wiki|info-requests)$/.test(r.path));

test.describe('선수 페이지 · 위키 탭', () => {
  test('서버 위키(기본 정보·섹션·이력 수)가 SSR 로 그려진다', async ({ page, api }) => {
    await page.goto(URL);
    await expect(page.getByRole('heading', { name: '기본 정보' })).toBeVisible();
    await expect(page.getByText('본명')).toBeVisible();
    await expect(page.locator('.pw-kv__row', { hasText: '본명' }).locator('.pw-kv__v')).toHaveText('최현준');
    // 생년월일은 `2000-07-22` → `2000.07.22`, 검토 중인 신청은 배지로.
    await expect(page.locator('.pw-kv__row', { hasText: '생년월일' }).locator('.pw-kv__v')).toHaveText('2000.07.22');
    await expect(page.getByText('수정 신청 검토 중')).toBeVisible();
    // 소속은 서버 teamName · 포지션.
    await expect(page.locator('.pw-kv__row', { hasText: '소속' }).locator('.pw-kv__v')).toHaveText('T1 · 탑');
    // 값이 없는 필드는 "-" 로 보인다.
    await expect(page.locator('.pw-kv__row', { hasText: '출신지' }).locator('.pw-kv__v')).toHaveText('-');
    await expect(page.getByRole('heading', { name: '커리어' })).toBeVisible();
    await expect(page.getByText('아직 아무도 안 썼어요. 첫 번째로 채워 주세요.')).toBeVisible();
    await expect(page.getByRole('button', { name: '이력 18' })).toBeVisible();
    await expect(page.getByText('탑신병자 수정')).toBeVisible();
    // 위키와 이력 첫 페이지(10건)를 읽었고, 쓰기는 없다.
    const reads = await api.reads();
    expect(reads.some((r) => r.path === '/api/mobile/players/339/wiki')).toBe(true);
    expect(reads.find((r) => r.path === '/api/mobile/players/339/wiki/revisions')?.query.size).toBe('10');
    expect(await wikiWrites(api)).toEqual([]);
  });

  test('정보 수정 신청: 근거 링크가 올바른 주소일 때만 제출되고, 본문이 서버로 가며, 그 항목이 검토 중으로 바뀐다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '정보 수정 신청' }).click();
    const sheet = page.getByRole('dialog', { name: '정보 수정 신청' });
    await expect(sheet).toBeVisible();
    // 검토 중인 생년월일은 고를 수 없다.
    await expect(sheet.getByRole('radio', { name: /생년월일/ })).toBeDisabled();
    const submit = sheet.getByRole('button', { name: '신청하기' });
    await expect(submit).toBeDisabled();
    await sheet.getByRole('radio', { name: '국적' }).click();
    await sheet.getByLabel('바꿀 값').fill('미국');
    await sheet.getByLabel('근거 링크').fill('example');
    await expect(sheet.getByText('https:// 로 시작하는 주소를 적어 주세요')).toBeVisible();
    await expect(submit).toBeDisabled();
    await sheet.getByLabel('근거 링크').fill('https://example.com/news/1');
    await sheet.getByLabel('메모').fill('기사 참고');
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByText('신청했어요. 운영진이 확인할게요')).toBeVisible();
    await expect(page.locator('.pw-kv__row', { hasText: '국적' }).getByText('수정 신청 검토 중')).toBeVisible();
    expect(await wikiWrites(api)).toEqual([
      {
        method: 'POST',
        path: '/api/mobile/players/339/info-requests',
        query: {},
        auth: true,
        body: { field: 'NATIONALITY', proposedValue: '미국', evidenceUrl: 'https://example.com/news/1', memo: '기사 참고' },
      },
    ]);
  });

  test('정보 수정 신청: 메모가 비면 본문에 싣지 않고, 항목 이름이 서버 값으로 옮겨진다(출신지 → BIRTHPLACE)', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '정보 수정 신청' }).click();
    const sheet = page.getByRole('dialog', { name: '정보 수정 신청' });
    await sheet.getByRole('radio', { name: '출신지' }).click();
    await sheet.getByLabel('바꿀 값').fill('서울');
    await sheet.getByLabel('근거 링크').fill('https://example.com/a');
    await sheet.getByRole('button', { name: '신청하기' }).click();
    await expect(page.getByText('신청했어요. 운영진이 확인할게요')).toBeVisible();
    const [w] = await wikiWrites(api);
    expect(w?.body).toEqual({ field: 'BIRTHPLACE', proposedValue: '서울', evidenceUrl: 'https://example.com/a' });
  });

  test('정보 수정 신청: 서버가 이미 검토 중이라고(409) 하면 안내하고 그 항목을 검토 중으로 둔다', async ({ page }) => {
    await page.goto(URL);
    // 화면은 모르는 사이에 같은 항목 신청이 들어갔다.
    await patchWiki({ pendingInfo: ['BIRTH_DATE', 'REAL_NAME'] });
    await page.getByRole('button', { name: '정보 수정 신청' }).click();
    const sheet = page.getByRole('dialog', { name: '정보 수정 신청' });
    await sheet.getByRole('radio', { name: '본명' }).click();
    await sheet.getByLabel('바꿀 값').fill('홍길동');
    await sheet.getByLabel('근거 링크').fill('https://example.com/b');
    await sheet.getByRole('button', { name: '신청하기' }).click();
    await expect(page.getByText('이미 검토 중인 항목이에요')).toBeVisible();
    await expect(page.locator('.pw-kv__row', { hasText: '본명' }).getByText('수정 신청 검토 중')).toBeVisible();
  });

  test('편집 저장: 섹션 전체·baseVersion 이 서버로 가고(삭제 요청한 문단은 빠진다), 응답으로 화면과 version 이 갱신된다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    await expect(editor).toBeVisible();
    // 기본 섹션에는 삭제 버튼이 없다.
    await expect(editor.getByRole('button', { name: '섹션 삭제' })).toHaveCount(1); // 자유 섹션(닉네임 유래)만
    // 에피소드 섹션에 문단 추가.
    const episode = editor.locator('section', { hasText: '에피소드' });
    await episode.getByRole('textbox', { name: '내용을 입력하세요' }).first().fill('월즈 결승에서 활약했다.');
    // 플레이스타일 두 번째 문단 삭제.
    const style = editor.locator('section', { hasText: '플레이스타일' });
    await style.getByRole('button', { name: '문단 삭제' }).nth(1).click();
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(editor).toBeHidden();
    await expect(page.getByText('저장했어요. 삭제는 검토 후 반영돼요')).toBeVisible();
    await expect(page.getByText('월즈 결승에서 활약했다.')).toBeVisible();
    await expect(page.getByText('한타에서는 이니시 각을 먼저 보는 편이다.')).toBeVisible();
    await expect(page.locator('.pw-ws', { hasText: '플레이스타일' }).getByText('삭제 검토 중')).toBeVisible();
    await expect(page.getByRole('button', { name: '이력 19' })).toBeVisible();
    // 내가 쓴 가장 최근 수정이라 마지막 편집이 "나" 로 보인다.
    await expect(page.getByText('나 수정')).toBeVisible();

    const [put] = await wikiWrites(api);
    expect(put).toMatchObject({ method: 'PUT', path: '/api/mobile/players/339/wiki', auth: true });
    expect(put?.body).toEqual({
      baseVersion: 0,
      summary: '내용 수정',
      sections: [
        {
          id: 'career',
          title: '커리어',
          paragraphs: [
            { id: 'c1', text: '2025 – T1' },
            { id: 'c2', text: '2023 – 2024 한화생명e스포츠' },
            { id: 'c3', text: '2022 Gen.G' },
          ],
        },
        // s2 는 삭제 요청이라 빠진다 — 서버가 삭제 검토 중으로 남긴다.
        { id: 'playstyle', title: '플레이스타일', paragraphs: [{ id: 's1', text: '탱커와 브루저를 고루 다룬다. 크산테·레넥톤 비중이 높다.' }] },
        { id: 'episode', title: '에피소드', paragraphs: [{ id: null, text: '월즈 결승에서 활약했다.' }] },
        { id: 'nick', title: '닉네임 유래', paragraphs: [{ id: 'n1', text: "게임 시작 아이템 '도란의 검·방패·반지'에서 따왔다." }] },
      ],
    });

    // 두 번째 저장은 응답으로 받은 새 version(1)을 baseVersion 으로 보낸다.
    await page.getByRole('button', { name: '편집' }).click();
    await editor.locator('section', { hasText: '커리어' }).getByRole('textbox').first().fill('2026 – T1 주장');
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(editor).toBeHidden();
    const puts = (await wikiWrites(api)).filter((w) => w.method === 'PUT');
    expect(puts).toHaveLength(2);
    expect(puts[1]?.body.baseVersion).toBe(1);
  });

  test('편집 저장: 그 사이 다른 사람이 저장했으면(409) 최신 본문으로 갈아끼우고 알린다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    await expect(editor).toBeVisible();
    await patchWiki({ bump: true }); // 편집 화면이 열려 있는 동안 다른 사람이 저장
    await editor.locator('section', { hasText: '커리어' }).getByRole('textbox').first().fill('2026 – T1 주장');
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('다른 사람이 먼저 저장했어요. 최신 내용으로 다시 불러왔어요')).toBeVisible();
    await expect(editor).toBeHidden();
    // 최신 본문(다른 사람의 문단)이 보이고, 내 수정은 반영되지 않았다.
    await expect(page.getByText('다른 사람이 쓴 문단')).toBeVisible();
    await expect(page.getByText('2026 – T1 주장')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '이력 19' })).toBeVisible();
    const [put] = await wikiWrites(api);
    expect(put?.body.baseVersion).toBe(0);
  });

  test('편집 저장: 편집이 제한된 회원이면(403) 안내하고 편집 버튼을 잠근다', async ({ page }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    await patchWiki({ blocked: true });
    await editor.locator('section', { hasText: '커리어' }).getByRole('textbox').first().fill('2026 – T1 주장');
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('편집이 제한돼 저장하지 못했어요')).toBeVisible();
    await expect(editor).toBeHidden();
    await expect(page.getByText('팬 위키 편집이 제한됐어요')).toBeVisible();
    await expect(page.getByRole('button', { name: '편집' })).toBeDisabled();
  });

  test('편집: 바뀐 것이 없으면 안내만 하고(서버로 안 보낸다), 변경이 있으면 닫기 전에 확인을 받는다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('바뀐 내용이 없어요')).toBeVisible();
    expect(await wikiWrites(api)).toEqual([]);

    await page.getByRole('button', { name: '편집' }).click();
    await editor.getByRole('textbox', { name: '내용을 입력하세요' }).first().fill('2026 – T1 주장');
    await editor.getByRole('button', { name: '닫기' }).click();
    const confirm = page.locator('dialog.wd-dialog', { hasText: '저장하지 않고 나갈까요?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: '계속 편집' }).click();
    await expect(editor).toBeVisible();
  });

  test('편집: 손잡이에서 ↑↓ 로 문단 순서를 바꾸면 서버로 바뀐 순서가 간다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    const style = editor.locator('section', { hasText: '플레이스타일' });
    const grips = style.getByRole('button', { name: '끌어서 순서 바꾸기' });
    await grips.nth(1).focus();
    await page.keyboard.press('ArrowUp');
    await expect(style.getByRole('textbox').first()).toHaveValue('한타에서는 이니시 각을 먼저 보는 편이다.');
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(page.locator('.pw-ws', { hasText: '플레이스타일' }).locator('.pw-ws__p').first()).toHaveText(
      '한타에서는 이니시 각을 먼저 보는 편이다.',
    );
    const [put] = await wikiWrites(api);
    const sent = put?.body.sections.find((s: { id: string }) => s.id === 'playstyle');
    expect(sent.paragraphs.map((p: { id: string }) => p.id)).toEqual(['s2', 's1']);
  });

  test('수정 이력: 첫 10건 → 펼칠 때 상세를 받고, 가려진 수정은 안내하며, 더 보기는 다음 페이지를 받는다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '이력 18' }).click();
    const hist = page.getByRole('dialog', { name: '수정 이력' });
    await expect(hist).toBeVisible();
    await expect(hist.locator('.pw-rev')).toHaveCount(10);
    // 되돌려진 수정(ㅇㅇ123, REVERTED)에는 신고 버튼이 없다 — 10건 중 9건.
    await expect(hist.getByRole('button', { name: '신고', exact: true })).toHaveCount(9);

    // 행을 펼치면 그 수정의 직전·직후 본문(`GET .../wiki/revisions/18`)에서 바뀐 문단이 나온다.
    await hist.getByRole('button', { name: /플레이스타일 · 한타 서술 구체화/ }).click();
    await expect(hist.getByText('+ 한타에서는 이니시 각을 먼저 보는 편이다.')).toBeVisible();
    await expect(hist.getByText('− 한타에서 앞라인을 선다.')).toBeVisible();
    expect((await api.reads()).some((r) => r.path === '/api/mobile/players/339/wiki/revisions/18')).toBe(true);

    // 신고 확정으로 본문이 가려진 수정.
    await hist.getByRole('button', { name: /신고 확정으로 되돌림/ }).click();
    await expect(hist.getByText('신고가 확정돼 내용을 볼 수 없어요')).toBeVisible();

    // 더 보기 — 남은 8건을 cursor 로 받는다.
    await hist.getByRole('button', { name: '이전 이력 8개 더 보기' }).click();
    await expect(hist.locator('.pw-rev')).toHaveCount(18);
    await expect(hist.getByRole('button', { name: /이전 이력/ })).toHaveCount(0);
    const more = (await api.reads()).find((r) => r.path.endsWith('/wiki/revisions') && 'cursor' in r.query);
    expect(more?.query).toEqual({ cursor: '9', size: '20' });
  });

  test('수정 이력 신고: 사유를 골라 접수하면 이 화면에 표시된다 — 서버 API 가 없어 요청은 0건이다', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '이력 18' }).click();
    const hist = page.getByRole('dialog', { name: '수정 이력' });
    await hist.getByRole('button', { name: '신고', exact: true }).first().click();
    const report = page.getByRole('dialog', { name: '신고 사유' });
    await expect(report).toBeVisible();
    const submit = report.getByRole('button', { name: '신고하기' });
    await expect(submit).toBeDisabled();
    await report.getByRole('radio', { name: '기타' }).click();
    await expect(submit).toBeDisabled();
    await report.getByLabel('어떤 점이 문제인지 알려주세요').fill('허위 사실이에요');
    await submit.click();
    await expect(page.getByText('신고가 접수되었어요.')).toBeVisible();
    expect(await api.requests()).toEqual([]);
    // 같은 수정은 다시 신고할 수 없다.
    await page.getByRole('button', { name: '이력 18' }).click();
    await expect(hist.getByRole('button', { name: '신고함' })).toBeDisabled();
  });

  test.describe('비로그인', () => {
    test.use({ auth: 'none' });

    test('읽을 수 있고, 편집·신청을 누르면 로그인으로 보낸다(서버로는 아무것도 안 나간다)', async ({ page, bridge, api }) => {
      await page.goto(URL);
      await expect(page.getByRole('heading', { name: '커리어' })).toBeVisible();
      await page.getByRole('button', { name: '편집' }).click();
      await expect(page.getByRole('dialog', { name: '팬 위키 편집' })).toBeHidden();
      await expect.poll(async () => (await bridge.calls('navigate')).length).toBeGreaterThan(0);
      await page.getByRole('button', { name: '정보 수정 신청' }).click();
      await expect(page.getByRole('dialog', { name: '정보 수정 신청' })).toBeHidden();
      expect(await api.requests()).toEqual([]);
    });
  });
});
