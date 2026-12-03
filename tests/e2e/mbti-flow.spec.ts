import { expect, test } from './fixtures';

const WORKPLACE_FORBIDDEN_WORDS = ['会议', '项目', 'KPI', '团建', '同事', '老板', '加班'];

test.describe('Vignette Persona E2E (9222 CDP)', () => {
  test('1. loads distinct scenarios for workplace vs youth personas without context leakage', async ({
    appPage: page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Vignette Persona' })).toBeVisible();

    await page.getByRole('button', { name: /职场人/ }).click();
    await expect(page).toHaveURL(/\/quiz$/);
    const workplacePrompt = (await page.getByTestId('question-prompt').textContent()) ?? '';
    expect(workplacePrompt).toContain('会议');

    await page.getByRole('button', { name: '返回首页' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: /青少年 \/ 儿童/ }).click();
    await expect(page).toHaveURL(/\/quiz$/);
    const youthPrompt = (await page.getByTestId('question-prompt').textContent()) ?? '';
    expect(youthPrompt).not.toBe(workplacePrompt);
    for (const word of WORKPLACE_FORBIDDEN_WORDS) {
      expect(youthPrompt).not.toContain(word);
    }
  });

  test('2. toggles transparent mode live, prevents auto-advance when on, and persists preference', async ({
    appPage: page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /职场人/ }).click();

    await expect(page.getByTestId('transparent-inspector')).toHaveCount(0);

    const toggle = page.getByRole('button', { name: /透明模式/ });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const inspector = page.getByTestId('transparent-inspector');
    await expect(inspector).toBeVisible();
    await expect(inspector).toContainText('E / I');
    await expect(inspector).toContainText('权重 ×3');

    await page.getByRole('button', { name: '非常像 A' }).click();
    await expect(inspector).toContainText('本题贡献 E +6');
    // Wait longer than 180ms to verify transparent mode does NOT auto-advance
    await page.waitForTimeout(350);
    await expect(page.getByText('Q01')).toBeVisible();

    // Closing hides inspector immediately
    await toggle.click();
    await expect(page.getByTestId('transparent-inspector')).toHaveCount(0);

    // Re-open and reload to verify localStorage persistence
    await toggle.click();
    await expect(page.getByTestId('transparent-inspector')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /透明模式/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('transparent-inspector')).toBeVisible();
  });

  test('3. enforces max 2 skips per dimension and restores quota upon re-answering', async ({
    appPage: page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /透明模式/ }).click();
    await page.getByRole('button', { name: /在校学生/ }).click();

    // Q01 (EI #1): skip -> 1/2
    await expect(page.getByTestId('skip-quota')).toHaveText('2/2');
    await page.getByRole('button', { name: /不适合我/ }).click();
    await expect(page.getByTestId('skip-quota')).toHaveText('1/2');

    // Step through Q02, Q03, Q04 -> Q05 (EI #2)
    for (let i = 0; i < 3; i += 1) {
      await page.getByRole('button', { name: '下一题' }).click();
      await page.getByRole('button', { name: '偏像 A' }).click();
    }
    await page.getByRole('button', { name: '下一题' }).click();
    await expect(page.getByText('Q05')).toBeVisible();

    // Skip EI #2 -> 0/2
    await page.getByRole('button', { name: /不适合我/ }).click();
    await expect(page.getByTestId('skip-quota')).toHaveText('0/2');

    // Step through Q06, Q07, Q08 -> Q09 (EI #3)
    for (let i = 0; i < 3; i += 1) {
      await page.getByRole('button', { name: '下一题' }).click();
      await page.getByRole('button', { name: '偏像 B' }).click();
    }
    await page.getByRole('button', { name: '下一题' }).click();
    await expect(page.getByText('Q09')).toBeVisible();

    await expect(page.getByRole('button', { name: /不适合我/ })).toBeDisabled();
    await expect(page.getByTestId('skip-quota')).toHaveText('0/2');

    // Return 4 questions back to Q05 and choose an answer -> quota restores to 1/2
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole('button', { name: '上一题' }).click();
    }
    await expect(page.getByText('Q05')).toBeVisible();
    await page.getByRole('button', { name: '非常像 A' }).click();
    await expect(page.getByTestId('skip-quota')).toHaveText('1/2');
  });

  test('4. completes all 36 questions with mid-quiz reload recovery and audits collapsed ledger', async ({
    appPage: page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /透明模式/ }).click();
    await page.getByRole('button', { name: /家庭主理人/ }).click();

    // Skip Q01 & Q02 (EI & SN), answer Q03–Q05 then reload mid-quiz
    await page.getByRole('button', { name: /不适合我/ }).click();
    await page.getByRole('button', { name: '下一题' }).click();
    await page.getByRole('button', { name: /不适合我/ }).click();
    await page.getByRole('button', { name: '下一题' }).click();

    for (let idx = 2; idx < 5; idx += 1) {
      await page.getByRole('button', { name: idx % 2 === 0 ? '偏像 A' : '非常像 B' }).click();
      await page.getByRole('button', { name: '下一题' }).click();
    }

    // Should be on Q06; reload and confirm session restored at Q06
    await expect(page.getByText('Q06')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Q06')).toBeVisible();

    // Finish Q06 through Q36
    for (let idx = 5; idx < 36; idx += 1) {
      await page.getByRole('button', { name: idx % 3 === 0 ? '非常像 A' : '偏像 B' }).click();
      if (idx < 35) {
        await page.getByRole('button', { name: '下一题' }).click();
      }
    }

    await page.getByRole('button', { name: '查看结果' }).click();
    await expect(page).toHaveURL(/\/result\/.+$/);

    const typeCode = (await page.getByTestId('result-type-code').textContent()) ?? '';
    expect(typeCode).toMatch(/^[EI][SN][TF][JP]$/);

    // Every dimension's bidirectional percentages sum to 100%
    for (const dim of ['EI', 'SN', 'TF', 'JP']) {
      const firstText = (await page.getByTestId(`dimension-first-pct-${dim}`).textContent()) ?? '';
      const secondText = (await page.getByTestId(`dimension-second-pct-${dim}`).textContent()) ?? '';
      const firstVal = Number.parseInt(firstText.replace('%', ''), 10);
      const secondVal = Number.parseInt(secondText.replace('%', ''), 10);
      expect(firstVal + secondVal, `Dimension ${dim} percentages must sum to 100`).toBe(100);
    }

    // Scoring ledger collapsed by default
    const ledgerTrigger = page.getByRole('button', { name: /完整计分账单/ });
    await expect(ledgerTrigger).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByTestId('scoring-ledger-panel')).toHaveCount(0);

    // Expand and verify all 36 rows + skip markers + filter tab
    await ledgerTrigger.click();
    await expect(ledgerTrigger).toHaveAttribute('aria-expanded', 'true');
    const panel = page.getByTestId('scoring-ledger-panel');
    await expect(panel.getByTestId('ledger-row')).toHaveCount(36);
    await expect(panel).toContainText('已跳过 · 分母剔除');
    await expect(ledgerTrigger).toContainText('34 题计入 · 2 题跳过');

    await panel.getByRole('tab', { name: 'S–N' }).click();
    await expect(panel.getByTestId('ledger-row')).toHaveCount(9);
  });

  test('5. verifies responsive layout, dark color scheme, and SPA reload fallback on /result/:id', async ({
    appPage: page,
  }) => {
    await page.goto('/');
    // Desktop horizontal overflow check
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBe(true);

    // Emulate dark color scheme and verify Apple dark canvas token #000000
    await page.emulateMedia({ colorScheme: 'dark' });
    const bgColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bgColor).toBe('rgb(0, 0, 0)');

    // Switch to mobile viewport 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /透明模式/ }).click();
    await page.getByRole('button', { name: /职场人/ }).click();

    const mobileQuizOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(mobileQuizOverflow).toBe(true);

    // Complete quickly via keyboard shortcuts 1 + ArrowRight
    for (let idx = 0; idx < 36; idx += 1) {
      await page.keyboard.press(idx % 2 === 0 ? '1' : '4');
      if (idx < 35) {
        await page.keyboard.press('ArrowRight');
      }
    }
    await page.getByRole('button', { name: '查看结果' }).click();
    await expect(page).toHaveURL(/\/result\/.+$/);

    const mobileResultOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(mobileResultOverflow).toBe(true);

    // Direct reload on /result/:id must recover result without 404
    const typeBeforeReload = await page.getByTestId('result-type-code').textContent();
    await page.reload();
    await expect(page.getByTestId('result-type-code')).toHaveText(typeBeforeReload ?? '');
  });
});
