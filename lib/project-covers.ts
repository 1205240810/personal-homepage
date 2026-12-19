import type { PreviewKind } from './workbench-projects';

// The same object identifies a project in the folio, catalogue and demo list.
export const projectCovers = {
  album: 'album',
  network: 'lab',
  delivery: 'delivery',
  cost: 'cost',
  bridge: 'bridge',
  workflow: 'workflow',
} as const satisfies Record<PreviewKind, string>;
