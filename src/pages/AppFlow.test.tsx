import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { getPersonaPortrait } from '@/data/portraits';

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('Vignette Persona core user flows', () => {
  it('renders 4 personas and 3 education levels, and respects session education boundaries', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    try {
      const user = userEvent.setup();
      renderApp(['/']);

      expect(screen.getByRole('button', { name: /职场人/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /在校学生/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /家庭主理人/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /青少年 \/ 儿童/ })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: '小学及以下' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: '中学' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: '大专及以上' })).toHaveAttribute('aria-selected', 'true');

      await user.click(screen.getByRole('button', { name: /职场人/ }));
      const workplacePrompt = screen.getByTestId('question-prompt').textContent;
      expect(workplacePrompt).toContain('会议');

      // Return home and switch to youth (no answered questions yet, switches directly)
      await user.click(screen.getByRole('button', { name: '返回首页' }));
      await user.click(screen.getByRole('button', { name: /青少年 \/ 儿童/ }));
      const youthPrompt = screen.getByTestId('question-prompt').textContent;
      expect(youthPrompt).not.toBe(workplacePrompt);
      expect(youthPrompt).not.toContain('会议');

      // Start an elementary session, answer Q01, switch home preference tab, and resume keeping elementary
      await user.click(screen.getByRole('button', { name: '返回首页' }));
      await user.click(screen.getByRole('tab', { name: '小学及以下' }));
      await user.click(screen.getByRole('button', { name: /家庭主理人/ }));
      await user.click(screen.getByRole('button', { name: '非常像 A' }));
      await user.click(screen.getByRole('button', { name: '返回首页' }));

      expect(screen.getByText('家庭主理人 · 小学及以下')).toBeInTheDocument();
      await user.click(screen.getByRole('tab', { name: '大专及以上' }));
      await user.click(screen.getByRole('button', { name: /继续/ }));
      await user.click(screen.getByRole('button', { name: '返回首页' }));
      expect(screen.getByText('家庭主理人 · 小学及以下')).toBeInTheDocument();

      // Clicking persona card (even same persona) opens restart confirmation dialog
      await user.click(screen.getByRole('button', { name: /家庭主理人/ }));
      const confirmDialog = screen.getByRole('dialog', { name: '重新开始测评' });
      expect(confirmDialog).toHaveTextContent('家庭主理人 · 小学及以下');
      expect(confirmDialog).toHaveTextContent('家庭主理人 · 大专及以上');
      await user.click(within(confirmDialog).getByRole('button', { name: '重新开始' }));
      await user.click(screen.getByRole('button', { name: '返回首页' }));
      expect(screen.getByText('家庭主理人 · 大专及以上')).toBeInTheDocument();
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('toggles transparent mode live and disables auto-advance when enabled', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    await user.click(screen.getByRole('button', { name: /职场人/ }));
    expect(screen.queryByTestId('transparent-inspector')).not.toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: /透明模式/ });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    const inspector = screen.getByTestId('transparent-inspector');
    expect(inspector).toHaveTextContent('E / I');
    expect(inspector).toHaveTextContent(/权重 ×[123]/);
    expect(inspector).toHaveTextContent('待作答');

    // Choosing option while transparent mode is ON shows delta and stays on Q01
    await user.click(screen.getByRole('button', { name: '非常像 A' }));
    expect(screen.getByTestId('transparent-inspector')).toHaveTextContent(/本题贡献 [EI] \+[246]/);
    expect(screen.getByText('Q01')).toBeInTheDocument();

    // Closing transparent mode removes inspector immediately
    await user.click(screen.getByRole('button', { name: /透明模式/ }));
    await waitFor(() => {
      expect(screen.queryByTestId('transparent-inspector')).not.toBeInTheDocument();
    });
  });

  it('enforces 2 skips per dimension and restores quota when re-answered', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    // Enable transparent mode so advancing is manual and deterministic
    await user.click(screen.getByRole('button', { name: /透明模式/ }));
    await user.click(screen.getByRole('button', { name: /在校学生/ }));

    // Q01 (EI #1): skip -> remaining 1/2
    expect(screen.getByTestId('skip-quota')).toHaveTextContent('2/2');
    await user.click(screen.getByRole('button', { name: /不适合我/ }));
    expect(screen.getByTestId('skip-quota')).toHaveTextContent('1/2');

    // Move through Q02 (SN), Q03 (TF), Q04 (JP) to Q05 (EI #2)
    for (let i = 0; i < 3; i += 1) {
      await user.click(screen.getByRole('button', { name: '下一题' }));
      await user.click(screen.getByRole('button', { name: '偏像 A' }));
    }
    await user.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('Q05')).toBeInTheDocument();

    // Skip EI #2 -> remaining 0/2
    await user.click(screen.getByRole('button', { name: /不适合我/ }));
    expect(screen.getByTestId('skip-quota')).toHaveTextContent('0/2');

    // Move through Q06, Q07, Q08 to Q09 (EI #3)
    for (let i = 0; i < 3; i += 1) {
      await user.click(screen.getByRole('button', { name: '下一题' }));
      await user.click(screen.getByRole('button', { name: '偏像 B' }));
    }
    await user.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('Q09')).toBeInTheDocument();

    // EI #3 skip button must be disabled at 0/2
    const skipBtnAtThird = screen.getByRole('button', { name: /不适合我/ });
    expect(skipBtnAtThird).toBeDisabled();
    expect(screen.getByTestId('skip-quota')).toHaveTextContent('0/2');

    // Navigate back 4 steps to Q05 (EI #2) and choose an answer -> quota restores to 1/2
    for (let i = 0; i < 4; i += 1) {
      await user.click(screen.getByRole('button', { name: '上一题' }));
    }
    expect(screen.getByText('Q05')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '非常像 A' }));
    expect(screen.getByTestId('skip-quota')).toHaveTextContent('1/2');
  });

  it('completes 36 questions under elementary education, renders education context and ledger sources, and supports retest', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    // Turn on transparent mode for deterministic manual stepping and select elementary education
    await user.click(screen.getByRole('button', { name: /透明模式/ }));
    await user.click(screen.getByRole('tab', { name: '小学及以下' }));
    await user.click(screen.getByRole('button', { name: /家庭主理人/ }));

    // Skip Q01 (EI #1), answer remaining 35 questions
    await user.click(screen.getByRole('button', { name: /不适合我/ }));
    await user.click(screen.getByRole('button', { name: '下一题' }));

    for (let idx = 1; idx < 36; idx += 1) {
      await user.click(screen.getByRole('button', { name: idx % 2 === 0 ? '偏像 A' : '非常像 B' }));
      if (idx < 35) {
        await user.click(screen.getByRole('button', { name: '下一题' }));
      }
    }

    await user.click(screen.getByRole('button', { name: '查看结果' }));

    const typeCode = screen.getByTestId('result-type-code').textContent ?? '';
    expect(typeCode).toMatch(/^[EI][SN][TF][JP]$/);
    expect(screen.getByText('小学及以下')).toBeInTheDocument();

    // Ledger is collapsed by default
    const ledgerTrigger = screen.getByRole('button', { name: /完整计分账单/ });
    expect(ledgerTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('scoring-ledger-panel')).not.toBeInTheDocument();

    // Expand ledger and inspect all 36 entries + skip badge + dimension tab filter
    await user.click(ledgerTrigger);
    expect(ledgerTrigger).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByTestId('scoring-ledger-panel');
    expect(within(panel).getAllByTestId('ledger-row')).toHaveLength(36);
    expect(panel).toHaveTextContent('已跳过 · 分母剔除');

    await user.click(within(panel).getByRole('tab', { name: 'E–I' }));
    expect(within(panel).getAllByTestId('ledger-row')).toHaveLength(9);

    // HistorySheet focuses container (not close button) and renders persona + education + count
    await user.click(screen.getByRole('button', { name: '历史记录' }));
    const historyDialog = screen.getByRole('dialog', { name: '历史记录' });
    expect(historyDialog).toHaveFocus();
    expect(within(historyDialog).getByRole('button', { name: '关闭' })).not.toHaveFocus();
    expect(historyDialog).toHaveTextContent(getPersonaPortrait(typeCode, 'homemaker').title);
    expect(historyDialog).toHaveTextContent('家庭主理人 · 小学及以下');
    expect(historyDialog).toHaveTextContent('35/36 题');

    // Close history and retest current persona + education
    await user.click(within(historyDialog).getByRole('button', { name: '关闭' }));
    await user.click(screen.getByRole('button', { name: '重测当前身份' }));
    expect(screen.getByText('Q01')).toBeInTheDocument();
  });

  it('keeps the 4 choice button DOM elements mounted across question transitions', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    await user.click(screen.getByRole('button', { name: /透明模式/ }));
    await user.click(screen.getByRole('button', { name: /职场人/ }));

    const strongABtn = screen.getByRole('button', { name: '非常像 A' });
    const leanABtn = screen.getByRole('button', { name: '偏像 A' });
    const leanBBtn = screen.getByRole('button', { name: '偏像 B' });
    const strongBBtn = screen.getByRole('button', { name: '非常像 B' });

    await user.click(strongABtn);
    await user.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('Q02')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: '非常像 A' })).toBe(strongABtn);
    expect(screen.getByRole('button', { name: '偏像 A' })).toBe(leanABtn);
    expect(screen.getByRole('button', { name: '偏像 B' })).toBe(leanBBtn);
    expect(screen.getByRole('button', { name: '非常像 B' })).toBe(strongBBtn);
  });

  it('opens QuestionJumpPopover from TopBar, pauses shortcuts, disables locked cells, and jumps to answered questions', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    await user.click(screen.getByRole('button', { name: /透明模式/ }));
    await user.click(screen.getByRole('button', { name: /职场人/ }));

    // Subpage TopBar has only one home-navigation button
    expect(screen.getAllByRole('button', { name: '返回首页' })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: '非常像 A' }));
    await user.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('Q02')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /打开题号跳转/ }));
    const jumpDialog = screen.getByRole('dialog', { name: '题号跳转' });
    expect(jumpDialog).toHaveFocus();
    expect(within(jumpDialog).getByRole('button', { name: /第 5 题/ })).toBeDisabled();

    // Shortcuts must not trigger underlying choice while jump dialog is open; Escape closes it
    await user.keyboard('1');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '题号跳转' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '非常像 A' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: /打开题号跳转/ }));
    await user.click(
      within(screen.getByRole('dialog', { name: '题号跳转' })).getByRole('button', {
        name: /第 1 题/,
      }),
    );
    expect(screen.queryByRole('dialog', { name: '题号跳转' })).not.toBeInTheDocument();
    expect(screen.getByText('Q01')).toBeInTheDocument();
  });

  it('renders clean empty state with start action for unknown result id', async () => {
    const user = userEvent.setup();
    renderApp(['/result/nonexistent']);

    expect(screen.getByText('未找到对应结果')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '开始测评' }));
    expect(screen.getByRole('button', { name: /职场人/ })).toBeInTheDocument();
  });
});
