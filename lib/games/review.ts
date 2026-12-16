import {
  BLACK,
  EMPTY,
  isForbidden,
  newGame,
  play,
  type GomokuState,
} from './gomoku.ts';
import { pointScore } from './gomoku-ai.ts';
import { solve, type Maze } from './maze.ts';

export function mazeReview(maze: Maze, walk: number[]) {
  const shortest = solve(maze, 0, maze.cells.length - 1);
  const onBest = new Set(shortest);
  let firstDetour = -1;
  for (let j = 1; j < walk.length; j++) {
    if (walk[j] !== shortest[j]) {
      firstDetour = j;
      break;
    }
  }
  const revisits = walk.length - new Set(walk).size;
  return { shortest, firstDetour, revisits, onBest };
}

// Rebuild the state before the chosen move. Evaluate points with the same
// static five-cell score as the AI and exclude every forbidden black move.
export function gomokuReview(final: GomokuState, ply: number) {
  if (
    final.winner === null ||
    ply < 1 ||
    ply > final.moves.length ||
    !Number.isInteger(ply)
  )
    return null;
  let before = newGame(final.renju, final.size);
  for (let i = 0; i < ply - 1; i++) before = play(before, final.moves[i]);
  const actual = final.moves[ply - 1],
    after = play(before, actual);
  const choices: { cell: number; score: number }[] = [];
  for (let i = 0; i < before.cells.length; i++) {
    if (
      before.cells[i] !== EMPTY ||
      (before.renju && before.toPlay === BLACK && isForbidden(before, i))
    )
      continue;
    choices.push({
      cell: i,
      score: pointScore(before.cells, before.size, i, before.toPlay),
    });
  }
  choices.sort((a, b) => b.score - a.score || a.cell - b.cell);
  const score = choices.find((choice) => choice.cell === actual)?.score;
  return {
    after,
    actual,
    score,
    side: before.toPlay,
    top: choices.slice(0, 3),
  };
}
