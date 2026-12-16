import {
  finishes,
  parts,
  moduleKeys,
  palettes,
  signals,
  type Build,
} from '@/lib/studio/forge';

export function composePoster(
  build: Build,
  dark: boolean,
  draw: (angle: number | null, w: number, h: number) => HTMLCanvasElement,
) {
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 1680;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('2d');
  const ink = dark ? '#f2f7ff' : '#182028',
    mute = dark ? '#b5c9d8' : '#505e68',
    line = dark ? '#30465a' : '#d0d4d3',
    accent = dark ? '#80e0f7' : '#b74214';
  pen.fillStyle = dark ? '#0e1b2b' : '#f6f5f1';
  pen.fillRect(0, 0, 2400, 1680);
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    weight = 500,
    mono = false,
  ) => {
    pen.fillStyle = color;
    pen.font =
      weight +
      ' ' +
      size +
      'px ' +
      (mono
        ? 'Menlo, monospace'
        : '"Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif');
    pen.fillText(s, x, y);
  };
  const rule = (x: number, y: number, a: number, b: number, color = line) => {
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(a, b);
    pen.strokeStyle = color;
    pen.lineWidth = 2;
    pen.stroke();
  };
  for (let i = 126; i < 1680; i += 38)
    for (let j = 229; j < 1488; j += 38) {
      pen.fillStyle = line;
      pen.fillRect(i, j, 2, 2);
    }
  rule(108, 176, 2292, 176);
  rule(108, 1510, 2292, 1510);
  rule(1694, 178, 1694, 1510);
  text('TSCJJ', 108, 123, 64, ink, 800);
  text('机甲制造局', 388, 118, 39, mute, 550);
  text('SURVEY UNIT    /    ' + build.serial, 1600, 116, 44, accent, 550, true);
  text('01   /   ASSEMBLY', 118, 249, 27, mute, 500, true);
  const ground = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
  ground.addColorStop(0, dark ? '#000b' : '#16253644');
  ground.addColorStop(1, '#16253600');
  pen.save();
  pen.translate(902, 1350);
  pen.scale(497, 91);
  pen.fillStyle = ground;
  pen.fillRect(-1, -1, 2, 2);
  pen.restore();
  pen.drawImage(draw(null, 1552, 1350), 118, 160);
  text('02   /   PROFILE', 1760, 249, 27, mute, 500, true);
  pen.drawImage(draw(Math.PI / 2, 512, 535), 1760, 270);
  rule(1760, 819, 2292, 819);
  text('03   /   COMPONENTS', 1760, 895, 27, mute, 500, true);
  for (const [i, id] of moduleKeys.entries()) {
    text(parts[id].label, 1760, 984 + i * 79, 33, mute);
    text(parts[id].names[build[id]], 1953, 984 + i * 79, 36, ink, 650);
  }
  const paint = palettes[build.palette],
    lamp = signals[build.light];
  [paint.shell, paint.trim, lamp.color].forEach((color, i) => {
    pen.fillStyle = color;
    pen.fillRect(1760 + i * 79, 1277, 64, 64);
    pen.strokeStyle = line;
    pen.strokeRect(1760 + i * 79, 1277, 64, 64);
  });
  text(
    paint.name + ' · ' + finishes[build.finish] + ' · ' + lamp.name + '灯',
    1760,
    1424,
    30,
    mute,
  );
  text('TSCJJ.COM  /  FORGE', 108, 1600, 28, mute, 550, true);
  text('FIELD NOTES    +    SERIES 01', 1783, 1600, 27, mute, 550, true);
  return canvas;
}
