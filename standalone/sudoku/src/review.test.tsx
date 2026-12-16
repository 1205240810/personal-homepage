// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import SudokuGame from './SudokuGame';
import { explainPuzzle } from './review';
import { fresh, conflicts } from './logic';
import bank from './puzzles.json';
import { SAVE_KEY } from './storage';

test('every puzzle has a complete replay without mutating its clues', () => {
  for (const { grid, grade } of bank) {
    const initial = [...grid],
      { trace, solved } = explainPuzzle(grid);
    expect(grid).toEqual(initial);
    expect(trace[0].grid).toEqual(initial);
    expect(trace.length).toBe(grade.steps);
    expect(solved.every(Boolean)).toBe(true);
    expect(conflicts(solved)).toEqual([]);
  }
}, 30000);
test('replay is available after completion, read-only, and returns to the solved board', () => {
  const p = bank.find((x) => x.difficulty === 'hard')!,
    { trace, solved } = explainPuzzle(p.grid);
  const snapshot = fresh(trace.at(-1)!.grid);
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ version: 1, puzzleId: p.id, snapshot, seconds: 20 }),
  );
  const onComplete = vi.fn();
  const { container } = render(<SudokuGame onComplete={onComplete} />);
  expect(screen.queryByText('逐步推理')).toBeNull();
  const idx = snapshot.grid.indexOf(0);
  fireEvent.click(container.querySelector('[data-cell="' + idx + '"]')!);
  fireEvent.click(screen.getByRole('button', { name: '填入 ' + solved[idx] }));
  const saved = localStorage.getItem(SAVE_KEY);
  const open = screen.getByRole('button', { name: '逐步推理' });
  open.focus();
  fireEvent.click(open);
  const dialog = within(screen.getByRole('dialog', { name: '逐步推理' }));
  expect(container.querySelectorAll('.sg-replay-grid span')).toHaveLength(81);
  fireEvent.click(dialog.getByText('显示解释'));
  expect(dialog.getByText(trace[0].move.explanation)).toBeTruthy();
  fireEvent.click(dialog.getByText('下一步'));
  fireEvent.change(dialog.getByLabelText('推理进度'), {
    target: { value: trace.length },
  });
  expect(dialog.getByText('九宫格已填满')).toBeTruthy();
  fireEvent.click(dialog.getByText('回到终局'));
  expect(document.activeElement).toBe(open);
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  expect(onComplete).toHaveBeenCalledTimes(1);
  cleanup();
  localStorage.clear();
});
