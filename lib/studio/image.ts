export const aspects = [
  { name: '原图', ratio: 0 },
  { name: '1 : 1', ratio: 1 },
  { name: '4 : 3', ratio: 4 / 3 },
  { name: '16 : 9', ratio: 16 / 9 },
  { name: '9 : 16', ratio: 9 / 16 },
];
export function cropBox(
  w: number,
  h: number,
  aspect: number,
  zoom: number,
  x: number,
  y: number,
) {
  const ratio = aspect || w / h;
  const width = Math.max(
    1,
    Math.min(w, Math.round(Math.min(w, h * ratio) / zoom)),
  );
  const height = Math.max(
    1,
    Math.min(h, Math.round(Math.min(h, w / ratio) / zoom)),
  );
  return {
    x: Math.round(((w - width) * x) / 100),
    y: Math.round(((h - height) * y) / 100),
    width,
    height,
  };
}
// Cluster a small, uniformly sampled thumbnail into representative swatches.
// Initial centers maximize distance weighted by area, reducing near-duplicates.
export function swatches(pixels: Uint8ClampedArray) {
  type Color = { r: number; g: number; b: number; n: number };
  const samples = new Map<number, Color>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 96) continue;
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2],
      k = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    const c = samples.get(k) ?? { r: 0, g: 0, b: 0, n: 0 };
    c.r += r;
    c.g += g;
    c.b += b;
    c.n++;
    samples.set(k, c);
  }
  const list = [...samples.values()]
    .map(({ r, g, b, n }) => ({ r: r / n, g: g / n, b: b / n, n }))
    .sort((a, b) => b.n - a.n);
  if (!list.length) return [];
  const dist = (a: Color, b: Color) =>
    (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
  let centers = [list[0]];
  for (let i = 1; i < 6; i++) {
    let next: Color | undefined,
      score = 0;
    for (const color of list) {
      const d = Math.min(...centers.map((c) => dist(c, color)));
      const value = Math.sqrt(color.n) * d;
      if (d > 400 && value > score) {
        score = value;
        next = color;
      }
    }
    if (!next) break;
    centers.push(next);
  }
  for (let j = 0; j < 5; j++) {
    const sums = centers.map(() => ({ r: 0, g: 0, b: 0, n: 0 }));
    for (const color of list) {
      let index = 0;
      for (let k = 1; k < centers.length; k++)
        if (dist(color, centers[k]) < dist(color, centers[index])) index = k;
      const dest = sums[index];
      dest.r += color.r * color.n;
      dest.g += color.g * color.n;
      dest.b += color.b * color.n;
      dest.n += color.n;
    }
    centers = sums
      .filter((c) => c.n)
      .map(({ r, g, b, n }) => ({ r: r / n, g: g / n, b: b / n, n }));
  }
  return centers
    .sort((a, b) => b.n - a.n)
    .map(
      (c) =>
        '#' +
        [c.r, c.g, c.b]
          .map((n) => Math.round(n).toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase(),
    );
}
