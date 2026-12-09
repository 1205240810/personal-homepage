export type View = { cell: number; x: number; y: number };

// An untouched board should still fit after rotating the phone. For a manually
// zoomed or panned board preserve the cell under the centre of the viewport.
export function resizedView(
  view: View,
  oldFit: View,
  fit: View,
  cols: number,
  rows: number,
): View {
  if (view.cell === oldFit.cell && view.x === oldFit.x && view.y === oldFit.y)
    return fit;
  const delta = (fit.cell - oldFit.cell) / 2;
  return {
    cell: view.cell,
    x: view.x + fit.x - oldFit.x + cols * delta,
    y: view.y + fit.y - oldFit.y + rows * delta,
  };
}
