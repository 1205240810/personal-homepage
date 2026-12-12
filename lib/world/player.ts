import Phaser from 'phaser';
import {
  ATLAS_COUNT,
  atlasKey,
  FOOT_Y,
  footstep,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  GROUND_DEPTH,
  HEIGHT_SCALE,
  POSES,
  poseFor,
  type ExplorerDirection,
} from './jointed-player';
import type { Point } from './types';

export function preloadPlayer(scene: Phaser.Scene) {
  for (let i = 0; i < ATLAS_COUNT; i++) {
    const key = atlasKey(i);
    if (!scene.textures.exists(key))
      scene.load.spritesheet(key, '/art/explorer/' + key + '.webp', {
        frameWidth: FRAME_WIDTH,
        frameHeight: FRAME_HEIGHT,
      });
  }
}

// A single soft ellipse supplies both contact and directional shadows.
// It is separate from the figure so the penumbra can contract on steps.
function makeShadow(scene: Phaser.Scene) {
  const key = 'hiker-shadow';
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 128, 128)!;
    const ctx = texture.context;
    const tint = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    tint.addColorStop(0, 'rgba(31,26,57,1)');
    tint.addColorStop(0.63, 'rgba(31,26,57,.76)');
    tint.addColorStop(1, 'rgba(31,26,57,0)');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 128, 128);
    texture.refresh();
  }
  return scene.add.image(0, 0, key);
}

/** All frames share a foot anchor. Contact shadows use the same samples as
 * the 3D rig so the supporting foot stays dark while the lifted foot fades. */
export class Explorer {
  readonly body: Phaser.GameObjects.Sprite;
  private readonly cast: Phaser.GameObjects.Image;
  private readonly feet: Phaser.GameObjects.Image[];
  private previousPose = -1;
  private previousStair = false;
  constructor(
    scene: Phaser.Scene,
    private readonly scale: number,
  ) {
    this.cast = makeShadow(scene).setRotation(0.28);
    this.feet = [makeShadow(scene), makeShadow(scene)];
    this.body = scene.add
      .sprite(0, 0, atlasKey(2), 0)
      .setOrigin(0.5, FOOT_Y / FRAME_HEIGHT)
      .setScale(scale);
  }
  draw(
    point: Point,
    direction: ExplorerDirection,
    frame: number,
    onStairs: boolean,
  ) {
    const { x, y } = point,
      scale = this.scale;
    const pose = direction * POSES + frame;
    if (
      pose === this.previousPose &&
      this.body.x === x &&
      this.body.y === y &&
      onStairs === this.previousStair
    )
      return;
    if (pose !== this.previousPose) {
      this.body.setTexture(
        atlasKey(Math.floor(direction / 2)),
        (direction % 2) * POSES + frame,
      );
      this.previousPose = pose;
    }
    this.previousStair = onStairs;
    this.body.setPosition(x, y).setDepth(y);
    const reach = onStairs ? 0.45 : 1;
    this.cast
      .setPosition(x + scale * 27 * reach, y + scale * 7 * reach)
      .setDisplaySize(scale * (58 + 60 * reach), scale * 29)
      .setAlpha(0.25)
      .setDepth(y - 0.2);
    const { phase, run, amount, grade } = poseFor(frame, direction);
    const angle = (direction * Math.PI) / 4,
      s = Math.sin(angle),
      c = Math.cos(angle);
    for (let i = 0; i < 2; i++) {
      const foot = footstep(phase, run, amount, i === 0 ? -1 : 1, grade);
      const dx = foot.x * c + (foot.y + 3) * s,
        dy = (foot.y + 3) * c - foot.x * s;
      this.feet[i]
        .setPosition(
          x + dx * scale,
          y + (dy * GROUND_DEPTH - foot.ground * HEIGHT_SCALE) * scale,
        )
        .setDisplaySize(
          (32 + foot.lift) * scale,
          (15 + foot.lift * 0.6) * scale,
        )
        .setAlpha(0.52 / (1 + foot.lift * 0.18))
        .setDepth(y - 0.1);
    }
  }
}
