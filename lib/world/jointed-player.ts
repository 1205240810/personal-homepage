/**
 * Shared by the offline 3D rig and the live gait. Directions start at the
 * bottom of the screen and advance through southeast, east, northeast.
 * All measurements are in unscaled model units. Orthographic projection
 * foreshortens the forward axis by sin(camera elevation).
 */
export type ExplorerDirection = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const WALK_FRAMES = 28;
export const RUN_FRAMES = 24;
export const WALK_STRIDE = 88;
export const RUN_STRIDE = 137;
export const STAIR_STRIDE = 72;
export const STAIR_FRAMES = 20;
// Mirrors the elevation of the courtyard camera at (1, -1, 0.9).
export const GROUND_DEPTH = 0.9 / Math.sqrt(2.81);
export const HEIGHT_SCALE = Math.sqrt(1 - GROUND_DEPTH ** 2);
export const FRAME_WIDTH = 104;
export const FRAME_HEIGHT = 176;
export const FOOT_Y = 149;
export const COLUMNS = 18;
const SETTLE_FRAMES = 8;
const FIRST_STAIR = 1 + WALK_FRAMES + RUN_FRAMES + 2 * SETTLE_FRAMES;
export const POSES = FIRST_STAIR + STAIR_FRAMES;
export const ATLAS_COUNT = 4;
export const atlasKey = (index: number) => 'hiker-' + index;

export function frameFor(
  phase: number,
  run: boolean,
  amount: number,
  climbing = false,
) {
  if (amount < 0.16) return 0;
  if (amount < 0.78)
    return (
      1 +
      WALK_FRAMES +
      RUN_FRAMES +
      (amount < 0.45 ? 0 : SETTLE_FRAMES) +
      (Math.round(phase * SETTLE_FRAMES) % SETTLE_FRAMES)
    );
  if (climbing)
    return FIRST_STAIR + (Math.round(phase * STAIR_FRAMES) % STAIR_FRAMES);
  const count = run ? RUN_FRAMES : WALK_FRAMES;
  return 1 + (run ? WALK_FRAMES : 0) + (Math.round(phase * count) % count);
}

export function poseFor(frame: number, direction: number) {
  if (frame >= FIRST_STAIR)
    return {
      phase: (frame - FIRST_STAIR) / STAIR_FRAMES,
      run: false,
      amount: 1,
      // Each staircase rises towards the back of the scene. Interpolate to
      // level footing for the two sideways poses used during turns.
      grade:
        direction === 2 || direction === 6
          ? 0
          : direction > 2 && direction < 6
            ? 0.3
            : -0.3,
    };
  if (frame === 0) return { grade: 0, phase: 0, run: false, amount: 0 };
  const offset = frame - 1;
  if (offset < WALK_FRAMES)
    return { grade: 0, phase: offset / WALK_FRAMES, run: false, amount: 1 };
  if (offset < WALK_FRAMES + RUN_FRAMES)
    return {
      grade: 0,
      phase: (offset - WALK_FRAMES) / RUN_FRAMES,
      run: true,
      amount: 1,
    };
  const settle = offset - WALK_FRAMES - RUN_FRAMES;
  return {
    grade: 0,
    phase: (settle % SETTLE_FRAMES) / SETTLE_FRAMES,
    run: false,
    amount: settle < SETTLE_FRAMES ? 0.29 : 0.62,
  };
}

/** During stance, move the boot backwards exactly as far as the body
 * advances. The return arc matches the same velocity on lift and contact. */
export function footstep(
  phase: number,
  run: boolean,
  amount: number,
  side: -1 | 1,
  grade = 0,
) {
  const t = (phase + (side === 1 ? 0.5 : 0)) % 1;
  const stance = run ? 0.34 : 0.56,
    stride = run ? RUN_STRIDE : grade ? STAIR_STRIDE : WALK_STRIDE;
  const reach = (stride * stance) / 2;
  const u = Math.max(0, (t - stance) / (1 - stance)),
    v = 1 - u;
  const overshoot = (stride * (1 - stance)) / 3;
  const swing =
    -(v ** 3) * reach -
    3 * v * v * u * (reach + overshoot) +
    3 * v * u * u * (reach + overshoot) +
    u ** 3 * reach;
  const lift = Math.max(0, Math.sin(Math.PI * u));
  const y =
    (u > 0 ? swing : reach - stride * t) * amount + side * 2 * (1 - amount);
  return {
    ground: grade * y,
    x: side * (10 - amount * 2),
    y,
    lift:
      lift ** 1.35 * (run ? 26 : grade ? 19 : 12) * (1.35 - 0.82 * u) * amount,
    tilt: lift * (1.3 - 1.8 * u) * (run ? 1.25 : 0.85) * amount,
  };
}
