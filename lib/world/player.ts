import Phaser from 'phaser';
import { drawExplorer, type ExplorerDirection } from './jointed-player';

export const STRIDE_FRAMES = 24;
export const PLAYER_DENSITY = 1.25;
const FOOT = 166 / 176;

/** Pack the complete cycle into a single texture below 2048 on either axis.
 * Draw the rim once around the silhouette, never around individual joints. */
export function makePlayerTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('explorer')) return;
  const cellW = 128 * PLAYER_DENSITY,
    cellH = 176 * PLAYER_DENSITY;
  const columns = 12,
    poses = STRIDE_FRAMES + 1;
  const texture = scene.textures.createCanvas(
    'explorer',
    cellW * columns,
    cellH * Math.ceil((poses * 4) / columns),
  )!;
  const pose = document.createElement('canvas');
  pose.width = cellW;
  pose.height = cellH;
  const ctx = pose.getContext('2d')!;
  ctx.scale(PLAYER_DENSITY, PLAYER_DENSITY);
  const atlas = texture.context;
  for (let direction = 0; direction < 4; direction++)
    for (let frame = 0; frame < poses; frame++) {
      const index = direction * poses + frame,
        x = (index % columns) * cellW,
        y = Math.floor(index / columns) * cellH;
      ctx.clearRect(0, 0, 128, 176);
      drawExplorer(
        ctx,
        direction as ExplorerDirection,
        (frame / STRIDE_FRAMES) * Math.PI * 2,
        frame < STRIDE_FRAMES,
      );
      atlas.shadowColor = 'rgba(255,222,148,0.95)';
      atlas.shadowOffsetY = -1.8;
      atlas.shadowBlur = 1.5;
      atlas.drawImage(pose, x, y);
      texture.add(
        frame === STRIDE_FRAMES
          ? `idle-${direction}`
          : `walk-${direction}-${frame}`,
        0,
        x,
        y,
        cellW,
        cellH,
      );
    }
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.refresh();
}

export function posePlayer(
  sprite: Phaser.GameObjects.Sprite,
  direction: ExplorerDirection,
  frame: number,
) {
  const name = frame < 0 ? `idle-${direction}` : `walk-${direction}-${frame}`;
  if (sprite.frame.name !== name) sprite.setFrame(name);
  if (sprite.originY !== FOOT) sprite.setOrigin(0.5, FOOT);
}
