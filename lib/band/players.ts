// A frame is an ordered list of shared vector commands. This keeps the original
// character shapes sharp without unpacking four full-resolution bitmap atlases.
import { root } from './notes';
type Program = {
  hz: number;
  tex: [number, number, number, string, number][];
  cmd: Array<(number | string)[]>;
  frames: number[][][];
};
type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasPattern;
const paths = new Map<string, Path2D>();
const palette = new Map<number, string>();
function hex(color: number) {
  let h = palette.get(color);
  if (!h) {
    h = '#' + color.toString(16).padStart(6, '0');
    palette.set(color, h);
  }
  return h;
}
function shape(path: string) {
  let p = paths.get(path);
  if (!p) {
    p = new Path2D(path);
    paths.set(path, p);
  }
  return p;
}
function textures(data: Program) {
  return data.tex.map(([bg, fg, opacity, chars, fontSize]) => {
    const tile = document.createElement('canvas');
    const w = Math.round(fontSize * 0.62);
    tile.width = w * 16;
    tile.height = fontSize * 12;
    const c = tile.getContext('2d')!;
    c.fillStyle = hex(bg);
    c.fillRect(0, 0, tile.width, tile.height);
    c.fillStyle = hex(fg);
    c.font = fontSize + 'px KBMono,monospace';
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 16; i++) {
        const code = i * 37 + j * 73 + i * j * 47;
        c.globalAlpha = opacity * (0.4 + (0.6 * ((code * 37) % 101)) / 101);
        c.fillText(chars[code % chars.length], i * w, (j + 0.85) * fontSize);
      }
    return c.createPattern(tile, 'repeat') ?? hex(bg);
  });
}
let pack: Promise<Program> | undefined;
export function prepareArt() {
  return (pack ??= fetch(root + 'players.json')
    .then(async (r) => {
      if (!r.ok) throw new Error('Band art not found');
      return (await r.json()) as Program;
    })
    .catch((err) => {
      pack = undefined;
      throw err;
    }));
}
export class Players {
  private textures: Paint[];
  private contexts: (CanvasRenderingContext2D | null)[];
  private last = [-1, -1, -1, -1, -1, -1];
  constructor(
    private data: Program,
    canvases: HTMLCanvasElement[],
  ) {
    this.textures = textures(data);
    this.contexts = canvases.map((el, i) => {
      el.width = i === 4 || i === 5 ? 420 : 560;
      el.height = el.width * 0.8;
      return el.getContext('2d');
    });
  }
  frame(i: number, t: number) {
    const f =
      i === 4 ? t : Math.floor(t * this.data.hz) % this.data.frames[i].length;
    if (f === this.last[i]) return;
    this.last[i] = f;
    const ctx = this.contexts[i];
    if (!ctx) return;
    const scale = ctx.canvas.width / 1000;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 1000, 800);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ix of this.data.frames[i][f]) this.draw(ctx, this.data.cmd[ix]);
  }
  private draw(c: Ctx, instruction: (number | string)[]) {
    // Numeric arguments are emitted by web_assets.py. Only an SVG path (op 2)
    // has a non-numeric operand.
    const d = instruction as number[];
    const [, x, y, w, h] = d;
    let fill = -1,
      stroke = -1,
      sw = 0,
      alpha = 1;
    let path: Path2D | undefined;
    switch (d[0]) {
      case 0:
        c.save();
        c.translate(x, y);
        c.rotate((d[5] * Math.PI) / 180);
        c.scale(w, h);
        return;
      case 1:
        c.restore();
        return;
      case 2:
        path = shape(String(instruction[1]));
        fill = d[2];
        stroke = d[3];
        sw = d[4];
        alpha = d[5];
        break;
      case 3:
        c.beginPath();
        if (d[6] && typeof c.roundRect === 'function')
          c.roundRect(x, y, w, h, Math.max(0, d[6]));
        else c.rect(x, y, w, h);
        fill = d[5];
        stroke = d[7];
        sw = d[8];
        alpha = d[9];
        break;
      case 4:
        c.beginPath();
        c.ellipse(x, y, Math.abs(w), Math.abs(h), 0, 0, Math.PI * 2);
        fill = d[5];
        stroke = d[6];
        sw = d[7];
        alpha = d[8];
        break;
      case 5:
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(w, h);
        stroke = d[5];
        sw = d[6];
        alpha = d[7];
        break;
      case 6:
        c.beginPath();
        c.arc(x, y, w, (h * Math.PI) / 180, (d[5] * Math.PI) / 180);
        stroke = d[6];
        sw = d[7];
        break;
      case 7:
        c.translate(x, y);
        return;
      default:
        return;
    }
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    if (fill !== -1) {
      c.fillStyle = fill < 0 ? this.textures[-2 - fill] : hex(fill);
      if (path) c.fill(path);
      else c.fill();
    }
    if (stroke !== -1 && sw > 0) {
      c.strokeStyle = hex(stroke);
      c.lineWidth = sw;
      if (path) c.stroke(path);
      else c.stroke();
    }
  }
}
