import { expect, test } from '../support/test';

/**
 * 선수 페이지 위키 탭 — 데이터 소스가 목(`lib/wiki/mock.ts`)이라 쓰기는 서버로 나가지 않고 화면 상태로만
 * 반영된다. 그래서 **쓰기 요청이 0건인지**도 같이 단언한다(없는 엔드포인트를 지어내 부르지 않는다).
 */
const URL = '/player/339?tab=wiki';

test.describe('선수 페이지 · 위키 탭', () => {
  test('잠금 기본 정보 카드와 팬 위키 섹션이 SSR 로 그려진다', async ({ page }) => {
    await page.goto(URL);
    await expect(page.getByRole('heading', { name: '기본 정보' })).toBeVisible();
    await expect(page.getByText('본명')).toBeVisible();
    await expect(page.getByText('수정 신청 검토 중')).toBeVisible();
    // 값이 없는 필드는 "-" 로 보인다(출처·자동 같은 캡션 없음).
    await expect(page.locator('.pw-kv__row', { hasText: '출신지' }).locator('.pw-kv__v')).toHaveText('-');
    await expect(page.getByRole('heading', { name: '커리어' })).toBeVisible();
    await expect(page.getByText('아직 아무도 안 썼어요. 첫 번째로 채워 주세요.')).toBeVisible();
    await expect(page.getByRole('button', { name: '이력 18' })).toBeVisible();
  });

  test('정보 수정 신청: 근거 링크가 올바른 주소일 때만 제출되고 그 항목이 검토 중으로 바뀐다', async ({ page, api }) => {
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
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByText('신청했어요. 운영진이 확인할게요')).toBeVisible();
    await expect(page.locator('.pw-kv__row', { hasText: '국적' }).getByText('수정 신청 검토 중')).toBeVisible();
    expect(await api.requests()).toEqual([]);
  });

  test('편집: 추가·수정은 바로 반영되고 기존 문단 삭제는 "삭제 검토 중" 으로 남는다', async ({ page, api }) => {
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
    expect(await api.requests()).toEqual([]);
  });

  test('편집: 바뀐 것이 없으면 안내만 하고, 변경이 있으면 닫기 전에 확인을 받는다', async ({ page }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '편집' }).click();
    const editor = page.getByRole('dialog', { name: '팬 위키 편집' });
    await editor.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('바뀐 내용이 없어요')).toBeVisible();

    await page.getByRole('button', { name: '편집' }).click();
    await editor.getByRole('textbox', { name: '내용을 입력하세요' }).first().fill('2026 – T1 주장');
    await editor.getByRole('button', { name: '닫기' }).click();
    const confirm = page.locator('dialog.wd-dialog', { hasText: '저장하지 않고 나갈까요?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: '계속 편집' }).click();
    await expect(editor).toBeVisible();
  });

  test('편집: 손잡이에서 ↑↓ 로 문단 순서를 바꾼다', async ({ page }) => {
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
  });

  test('수정 이력: 행을 펼치고 신고 사유를 골라 접수한다(기타는 상세 필수)', async ({ page, api }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: '이력 18' }).click();
    const hist = page.getByRole('dialog', { name: '수정 이력' });
    await expect(hist).toBeVisible();
    // 되돌려진 수정(ㅇㅇ123)에는 신고 버튼이 없다.
    await expect(hist.getByRole('button', { name: '신고', exact: true })).toHaveCount(3);
    await hist.getByRole('button', { name: /플레이스타일 · 한타 서술 구체화/ }).click();
    await expect(hist.getByText('한타에서는 이니시 각을 먼저 보는 편이다.')).toBeVisible();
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

    test('읽을 수 있고, 편집·신청을 누르면 로그인으로 보낸다', async ({ page, bridge }) => {
      await page.goto(URL);
      await expect(page.getByRole('heading', { name: '커리어' })).toBeVisible();
      await page.getByRole('button', { name: '편집' }).click();
      await expect(page.getByRole('dialog', { name: '팬 위키 편집' })).toBeHidden();
      await expect.poll(async () => (await bridge.calls('navigate')).length).toBeGreaterThan(0);
      await page.getByRole('button', { name: '정보 수정 신청' }).click();
      await expect(page.getByRole('dialog', { name: '정보 수정 신청' })).toBeHidden();
    });
  });
});
