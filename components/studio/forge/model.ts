import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { palettes, signals, type Build } from '@/lib/studio/forge';

type Vec = [number, number, number];
type Side = 'x' | 'z' | 'y';
type Skin = T.MeshStandardMaterial;
export type Module = { group: T.Group; offset: Vec };
export function makeSurveyor(build: Build) {
  const palette = palettes[build.palette];
  const materials = new Set<Skin>();
  function surface(
    color: string,
    metalness: number,
    roughness: number,
    emissive?: string,
  ) {
    const mat = new T.MeshStandardMaterial({ color, metalness, roughness });
    if (emissive) {
      mat.emissive.set(emissive);
      mat.emissiveIntensity = 1.45;
    }
    materials.add(mat);
    return mat;
  }
  const shell = surface(
    palette.shell,
    [0.12, 0.63, 0.14][build.finish],
    [0.58, 0.29, 0.15][build.finish],
  );
  const trim = surface(palette.trim, 0.21, 0.36);
  const steel = surface('#82909a', 0.76, 0.31);
  const gunmetal = surface('#3c4852', 0.58, 0.32);
  const rubber = surface('#1d232c', 0.1, 0.71);
  const glass = surface('#0b1922', 0.37, 0.14);
  const dark = surface('#111720', 0.28, 0.46);
  const light = surface(
    signals[build.light].color,
    0.05,
    0.22,
    signals[build.light].color,
  );
  const white = surface('#e2e4dc', 0.26, 0.4);
  const model = new T.Group();
  const modules: Module[] = [];
  const labels: T.CanvasTexture[] = [];
  // Components that move together are batched once per material, including
  // all of their rivets and seams, to keep the draw count down on phones.
  function part(offset: Vec) {
    const group = new T.Group(),
      batch = new Map<Skin, T.BufferGeometry[]>();
    model.add(group);
    modules.push({ group, offset });
    function put(
      g: T.BufferGeometry,
      mat: Skin,
      p: Vec,
      angle: Vec = [0, 0, 0],
    ) {
      if (g.index) {
        const flat = g.toNonIndexed();
        g.dispose();
        g = flat;
      }
      g.deleteAttribute('uv');
      g.rotateX(angle[0]);
      g.rotateZ(angle[2]);
      g.rotateY(angle[1]);
      g.translate(...p);
      if (!batch.has(mat)) batch.set(mat, []);
      batch.get(mat)!.push(g);
    }
    function box(mat: Skin, p: Vec, size: Vec, r = 0.06, angle?: Vec) {
      const g = r
        ? new RoundedBoxGeometry(...size, r > 0.15 ? 3 : r > 0.035 ? 2 : 1, r)
        : new T.BoxGeometry(...size);
      put(g, mat, p, angle);
    }
    function drum(
      mat: Skin,
      p: Vec,
      r: number,
      d: number,
      axis: Side = 'z',
      top = r,
      segments = 32,
    ) {
      put(
        new T.CylinderGeometry(top, r, d, segments),
        mat,
        p,
        axis === 'z'
          ? [Math.PI / 2, 0, 0]
          : axis === 'x'
            ? [0, 0, Math.PI / 2]
            : [0, 0, 0],
      );
    }
    function ring(
      mat: Skin,
      p: Vec,
      r: number,
      thick: number,
      axis: Side = 'z',
    ) {
      put(
        new T.TorusGeometry(r, thick, 8, 40),
        mat,
        p,
        axis === 'x'
          ? [0, Math.PI / 2, 0]
          : axis === 'y'
            ? [Math.PI / 2, 0, 0]
            : [0, 0, 0],
      );
    }
    function plate(
      mat: Skin,
      p: Vec,
      polygon: [number, number][],
      depth: number,
      bevel = 0.045,
      angle?: Vec,
    ) {
      const shape = new T.Shape(polygon.map(([x, y]) => new T.Vector2(x, y)));
      const g = new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel > 0,
        bevelSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      g.translate(0, 0, -depth / 2);
      put(g, mat, p, angle);
    }
    function rod(mat: Skin, a: Vec, b: Vec, r: number) {
      const start = new T.Vector3(...a),
        end = new T.Vector3(...b);
      const delta = end.clone().sub(start);
      const g = new T.CylinderGeometry(r, r, delta.length(), 12);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          delta.normalize(),
        ),
      );
      put(g, mat, start.lerp(end, 0.5).toArray());
    }
    function cable(pts: Vec[], r = 0.035, mat = rubber) {
      put(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts.map((pt) => new T.Vector3(...pt))),
          22,
          r,
          7,
          false,
        ),
        mat,
        [0, 0, 0],
      );
    }
    function hub(x: number, y: number, z: number, r: number, sign: number) {
      drum(dark, [x, y, z], r, 0.14, 'x');
      drum(steel, [x + 0.072 * sign, y, z], r * 0.83, 0.064, 'x');
      drum(gunmetal, [x + 0.115 * sign, y, z], r * 0.66, 0.039, 'x');
      drum(dark, [x + 0.14 * sign, y, z], r * 0.39, 0.04, 'x', r * 0.39, 6);
      drum(steel, [x + 0.165 * sign, y, z], r * 0.22, 0.024, 'x', r * 0.22, 6);
    }
    function eye(x: number, y: number, z: number, r: number) {
      drum(dark, [x, y, z], r, 0.13);
      ring(steel, [x, y, z + 0.065], r * 0.84, r * 0.074);
      drum(glass, [x, y, z + 0.07], r * 0.76, 0.035);
      ring(light, [x, y, z + 0.093], r * 0.54, r * 0.058);
      drum(light, [x, y, z + 0.091], r * 0.32, 0.042);
      drum(white, [x - r * 0.18, y + r * 0.18, z + 0.115], r * 0.09, 0.012);
    }
    function fastener(x: number, y: number, z: number, r = 0.031) {
      drum(gunmetal, [x, y, z], r, 0.02, 'z', r, 6);
    }
    function label(p: Vec, w: number, h: number, text: string, angle = 0) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 192;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#f5f3e8';
      ctx.font = '900 160px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 106, 492);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      labels.push(map);
      const mat = surface('#ffffff', 0.07, 0.52);
      mat.map = map;
      mat.transparent = true;
      mat.depthWrite = false;
      const decal = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      decal.position.set(...p);
      decal.rotation.y = angle;
      group.add(decal);
    }
    function end() {
      for (const [mat, entries] of batch) {
        const geometry = mergeGeometries(entries);
        for (const entry of entries) entry.dispose();
        const mesh = new T.Mesh(geometry, mat);
        mesh.castShadow = mat !== light;
        mesh.receiveShadow = mat !== light;
        group.add(mesh);
      }
      batch.clear();
    }
    return {
      box,
      drum,
      ring,
      plate,
      rod,
      cable,
      hub,
      eye,
      fastener,
      label,
      end,
    };
  }
  const sides = [-1, 1];
  // The head is a floating optical assembly with a split helmet shell.
  {
    const { box, drum, rod, hub, eye, plate, fastener, end } = part([
      0, 1.04, 0.12,
    ]);
    const h = build.head;
    drum(steel, [0, 4.08, 0], 0.36, 0.36, 'y');
    box(gunmetal, [0, 4.57, -0.04], [1.57, 1.06, 1.27], 0.29);
    box(glass, [0, 4.63, 0.23], [1.79, 0.85, 1.39], 0.28);
    plate(
      shell,
      [0, 4.22, 0.22],
      [
        [-0.72, 0.12],
        [-0.56, -0.14],
        [-0.34, -0.24],
        [0.34, -0.24],
        [0.56, -0.14],
        [0.72, 0.12],
        [0.6, 0.17],
        [-0.6, 0.17],
      ],
      1.14,
      0.075,
    );
    box(dark, [0, 4.23, 0.853], [0.51, 0.13, 0.038], 0.04);
    for (let j = -2; j <= 2; j++)
      box(steel, [j * 0.085, 4.23, 0.882], [0.035, 0.084, 0.026], 0.007);
    box(shell, [0, 5.02, 0.06], [h === 1 ? 1.98 : 1.9, 0.63, 1.75], 0.29);
    box(
      shell,
      [0, 4.94, 0.7],
      [h === 1 ? 2 : 1.85, 0.26, 0.74],
      0.12,
      [-0.18, 0, 0],
    );
    box(trim, [0, 5.326, 0.03], [0.27, 0.023, 0.83], 0.009);
    for (const s of sides) {
      box(shell, [s * 0.88, 4.68, -0.02], [0.27, 0.88, 0.96], 0.13);
      hub(s * 1.009, 4.66, 0.05, 0.32, s);
      drum(trim, [s * 1.19, 4.66, 0.05], 0.067, 0.022, 'x');
      box(trim, [s * 0.701, 4.97, 1.034], [0.17, 0.07, 0.037], 0.016);
      box(shell, [s * 0.686, 4.32, 0.55], [0.25, 0.27, 0.52], 0.08, [
        0.12,
        0,
        s * 0.22,
      ]);
      fastener(s * 0.687, 4.32, 0.812);
      for (let j = 0; j < 3; j++)
        box(
          rubber,
          [s * (0.32 + j * 0.127), 5.292, -0.395],
          [0.066, 0.07, 0.28],
          0.016,
        );
      if (h === 2 || s === -1) {
        drum(gunmetal, [s * 0.82, 5.23, -0.41], 0.09, 0.22, 'y');
        rod(
          steel,
          [s * 0.82, 5.2, -0.41],
          [s * 0.94, h === 2 ? 5.62 : 5.9, -0.55],
          0.024,
        );
        box(
          h === 2 ? trim : light,
          [s * 0.94, h === 2 ? 5.62 : 5.9, -0.55],
          [0.067, 0.095, 0.067],
          0.025,
        );
      }
    }
    if (h === 0) {
      eye(0, 4.624, 0.94, 0.285);
      for (const s of sides)
        box(gunmetal, [s * 0.474, 4.62, 0.931], [0.22, 0.035, 0.019], 0.01);
    } else if (h === 1) {
      box(dark, [0, 4.6, 0.937], [1.32, 0.31, 0.155], 0.08);
      box(light, [0, 4.63, 1.013], [1.12, 0.092, 0.04], 0.02);
      for (let i = 0; i < 3; i++)
        box(steel, [-0.42 + i * 0.088, 4.522, 1.016], [0.052, 0.026, 0.015], 0);
    } else {
      for (const s of sides) {
        drum(trim, [s * 0.349, 4.62, 0.936], 0.31, 0.23);
        eye(s * 0.349, 4.62, 1.066, 0.289);
      }
    }
    for (let i = 0; i < 5; i++)
      box(rubber, [(i - 2) * 0.17, 4.98, -0.815], [0.094, 0.22, 0.07], 0.023);
    end();
  }
  {
    const { box, drum, ring, plate, cable, eye, fastener, label, end } = part([
      0, 0, 0,
    ]);
    const h = build.hull;
    drum(gunmetal, [0, 3.961, 0], 0.52, 0.21, 'y');
    ring(steel, [0, 4.025, 0], 0.49, 0.032, 'y');
    box(rubber, [0, 3.184, 0], [1.91, 1.45, 1.31], 0.27);
    plate(
      shell,
      [0, 3.21, 0.048],
      [
        [-0.92, 0.5],
        [-0.79, 0.68],
        [0.79, 0.68],
        [0.92, 0.5],
        [0.8, -0.37],
        [0.55, -0.6],
        [-0.55, -0.6],
        [-0.8, -0.37],
      ],
      1.28,
      0.115,
    );
    plate(
      gunmetal,
      [0, 3.218, 0.817],
      [
        [-0.83, 0.37],
        [-0.66, 0.514],
        [0.66, 0.514],
        [0.83, 0.37],
        [0.672, -0.295],
        [0.465, -0.445],
        [-0.465, -0.445],
        [-0.672, -0.295],
      ],
      0.082,
      0.054,
    );
    plate(
      rubber,
      [0, 3.18, 0.92],
      [
        [-0.63, 0.265],
        [0.63, 0.265],
        [0.53, -0.17],
        [0.385, -0.313],
        [-0.385, -0.313],
        [-0.53, -0.17],
      ],
      0.051,
      0.034,
    );
    for (const s of sides) {
      box(trim, [s * 0.616, 3.6, 0.958], [0.436, 0.122, 0.108], 0.026, [
        0,
        0,
        s * 0.14,
      ]);
      for (let j = 0; j < 3; j++)
        box(
          steel,
          [s * (0.542 - j * 0.05), 3.28 - j * 0.12, 0.98],
          [0.154, 0.055, 0.043],
          0.015,
          [0, 0, s * 0.12],
        );
      fastener(s * 0.606, 3.463, 0.944);
      fastener(s * 0.48, 2.849, 0.922);
      box(steel, [s * 1.05, 3.44, -0.03], [0.46, 0.81, 0.75], 0.13);
      box(rubber, [s * 1.22, 3.44, -0.02], [0.22, 0.84, 0.78], 0.12);
      box(shell, [s * 0.84, 2.96, 0.39], [0.42, 0.86, 0.64], 0.1, [
        0.1,
        0,
        -s * 0.15,
      ]);
      for (let j = 0; j < 3; j++)
        box(
          dark,
          [s * 0.87, 3.075 - j * 0.086, 0.719 + j * 0.01],
          [0.225, 0.044, 0.04],
          0.012,
          [0, 0, s * 0.2],
        );
      cable(
        [
          [s * 0.74, 3.62, -0.46],
          [s * 1.14, 3.76, -0.78],
          [s * 1.36, 3.41, -0.65],
        ],
        0.062,
      );
      cable(
        [
          [s * 0.73, 2.87, -0.32],
          [s * 0.674, 2.36, 0.53],
          [s * 0.345, 2.28, 0.46],
        ],
        0.055,
        gunmetal,
      );
    }
    if (h === 0) {
      drum(trim, [0, 3.199, 1.008], 0.365, 0.108);
      eye(0, 3.199, 1.075, 0.322);
    } else if (h === 1) {
      for (let j = 0; j < 5; j++)
        box(
          j === 0 ? light : steel,
          [0, 3.39 - j * 0.099, 1],
          [0.72 - j * 0.042, 0.058, 0.098],
          0.012,
        );
    } else {
      box(shell, [0, 3.192, 1.031], [0.78, 0.62, 0.165], 0.091);
      box(dark, [0, 3.23, 1.121], [0.66, 0.33, 0.029], 0.025);
      label([0, 3.23, 1.139], 0.46, 0.201, build.serial);
      box(light, [0, 3.009, 1.115], [0.41, 0.035, 0.022], 0.009);
    }
    box(gunmetal, [0, 3.24, -0.815], [1.57, 1.26, 0.54], 0.095);
    box(shell, [0, 3.24, -1.04], [1.232, 1.04, 0.31], 0.09);
    box(trim, [0, 3.535, -1.19], [1.01, 0.156, 0.035], 0.01);
    for (let i = 0; i < 4; i++)
      box(rubber, [0, 3.286 - i * 0.1, -1.201], [0.93, 0.052, 0.035], 0.01);
    if (h === 2)
      for (const s of sides) {
        drum(steel, [s * 0.695, 3.383, -1.241], 0.277, 1.663, 'y');
        drum(shell, [s * 0.695, 3.383, -1.241], 0.302, 1.142, 'y');
        for (const y of [3.74, 3.05])
          ring(trim, [s * 0.695, y, -1.241], 0.312, 0.048, 'y');
        drum(dark, [s * 0.695, 4.235, -1.241], 0.168, 0.119, 'y');
      }
    for (let i = 0; i < 3; i++)
      drum(i === 1 ? steel : rubber, [0, 2.55 - i * 0.13, 0], 0.64, 0.136, 'y');
    box(gunmetal, [0, 2.095, 0], [1.65, 0.458, 1.05], 0.134);
    box(trim, [0, 2.109, 0.526], [0.689, 0.342, 0.138], 0.053);
    box(dark, [0, 2.109, 0.61], [0.32, 0.141, 0.025], 0.014);
    for (const s of sides)
      box(shell, [s * 0.674, 2.101, 0.386], [0.518, 0.453, 0.462], 0.092, [
        0.07,
        0,
        s * 0.17,
      ]);
    end();
  }
  for (const s of sides) {
    const { box, drum, rod, ring, hub, plate, cable, fastener, label, end } =
      part([s * 0.908, 0.084, 0]);
    const a = build.arms,
      x = 1.678 * s;
    drum(dark, [s * 1.477, 3.493, 0], 0.504, 0.546, 'x');
    box(shell, [x, 3.628, 0.024], [1.03, 0.912, 1.31], 0.25, [0, 0, -s * 0.18]);
    box(trim, [s * 1.769, 3.675, 0.036], [0.191, 0.931, 1.326], 0.084, [
      0,
      0,
      -s * 0.18,
    ]);
    box(shell, [s * 1.67, 3.491, 0.583], [0.874, 0.472, 0.232], 0.079, [
      0,
      0,
      -s * 0.18,
    ]);
    box(gunmetal, [x, 3.521, 0.688], [0.55, 0.247, 0.045], 0.026);
    label([x, 3.52, 0.717], 0.436, 0.182, s > 0 ? build.serial : 'TS');
    hub(s * 2.147, 3.58, -0.04, 0.276, s);
    box(gunmetal, [x, 2.936, 0], [0.599, 0.789, 0.619], 0.105, [
      0.03,
      0,
      s * 0.063,
    ]);
    drum(steel, [x, 2.681, 0.061], 0.347, 0.77, 'x');
    hub(s * 2.054, 2.681, 0.061, 0.283, s);
    for (const side of sides) {
      rod(
        steel,
        [x + side * 0.16, 3.227, 0.289],
        [x + side * 0.16, 2.723, 0.303],
        0.054,
      );
      rod(
        rubber,
        [x + side * 0.16, 3.036, 0.292],
        [x + side * 0.16, 2.695, 0.303],
        0.076,
      );
    }
    cable(
      [
        [x, 3.358, -0.462],
        [s * 1.929, 2.898, -0.49],
        [s * 1.893, 2.149, 0.092],
      ],
      0.073,
    );
    const wrist = x + s * 0.035;
    box(
      gunmetal,
      [x, 2.15, 0.402],
      [0.697, 1.039, 0.734],
      0.117,
      [-0.48, 0, 0],
    );
    const wide = a === 2 ? 0.492 : 0.386;
    plate(
      a === 2 ? trim : shell,
      [x, 2.189, 0.483],
      [
        [-wide, 0.29],
        [-wide + 0.055, 0.44],
        [wide - 0.055, 0.44],
        [wide, 0.29],
        [wide - 0.04, -0.333],
        [wide - 0.112, -0.424],
        [-wide + 0.112, -0.424],
        [-wide + 0.04, -0.333],
      ],
      0.7,
      0.082,
      [-0.48, 0, 0],
    );
    box(
      a === 2 ? shell : trim,
      [x, 2.219, 0.958],
      [wide * 1.467, 0.131, 0.059],
      0.026,
      [-0.48, 0, 0],
    );
    for (let j = -1; j <= 1; j++)
      box(
        rubber,
        [x + j * 0.126, 2.088, 1.02],
        [0.06, 0.093, 0.048],
        0.014,
        [-0.48, 0, 0],
      );
    for (const t of sides) fastener(x + t * 0.255, 2.619, 0.762);
    drum(rubber, [wrist, 1.693, 0.788], 0.282, 0.317, 'y');
    ring(steel, [wrist, 1.653, 0.788], 0.286, 0.039, 'y');
    if (a === 0) {
      box(gunmetal, [wrist, 1.433, 0.846], [0.614, 0.395, 0.631], 0.101);
      for (let j = -1; j <= 1; j++) {
        box(
          rubber,
          [wrist + j * 0.177, 1.323, 1.104],
          [0.158, 0.367, 0.289],
          0.045,
        );
        box(
          steel,
          [wrist + j * 0.177, 1.386, 1.219],
          [0.146, 0.152, 0.088],
          0.022,
        );
        box(
          gunmetal,
          [wrist + j * 0.177, 1.149, 1.014],
          [0.159, 0.168, 0.414],
          0.052,
          [0.122, 0, 0],
        );
      }
      box(
        gunmetal,
        [wrist - s * 0.289, 1.365, 0.934],
        [0.208, 0.326, 0.361],
        0.059,
        [-0.285, 0, s * 0.314],
      );
    } else if (a === 1) {
      drum(steel, [wrist, 1.491, 0.784], 0.342, 0.17, 'y');
      for (const t of sides) {
        box(
          gunmetal,
          [wrist + t * 0.312, 1.31, 0.786],
          [0.145, 0.43, 0.235],
          0.029,
          [0, 0, t * 0.435],
        );
        box(
          trim,
          [wrist + t * 0.281, 1.002, 0.783],
          [0.141, 0.342, 0.221],
          0.026,
          [0, 0, -t * 0.672],
        );
        box(
          rubber,
          [wrist + t * 0.179, 0.902, 0.78],
          [0.093, 0.14, 0.212],
          0.011,
        );
      }
    } else {
      box(gunmetal, [wrist, 1.41, 0.79], [0.67, 0.326, 0.67], 0.08);
      drum(steel, [wrist, 1.247, 0.79], 0.225, 0.207, 'y');
      cable(
        [
          [wrist, 1.2, 0.79],
          [wrist + 0.221 * s, 0.974, 0.79],
          [wrist + 0.183 * s, 0.777, 0.79],
          [wrist - 0.092 * s, 0.707, 0.79],
          [wrist - 0.24 * s, 0.929, 0.79],
        ],
        0.085,
        trim,
      );
    }
    end();
  }
  for (const s of sides) {
    const { box, drum, hub, rod, plate, fastener, end } = part([
      s * 0.329,
      -0.985,
      0,
    ]);
    const b = build.base,
      x = s * 0.69;
    if (b === 2) {
      box(dark, [x, 1.567, -0.055], [0.819, 0.737, 0.686], 0.094);
      hub(x + s * 0.339, 1.604, 0, 0.352, s);
      box(shell, [x, 1.202, 0.056], [1.222, 0.723, 2.12], 0.178);
      box(rubber, [x, 0.665, 0], [1.095, 1.126, 2.793], 0.48);
      for (let j = -3; j <= 3; j++)
        box(gunmetal, [x, 0.103, j * 0.277], [1.132, 0.157, 0.197], 0.02);
      for (const t of sides)
        for (let j = 0; j < 8; j++) {
          const angle = (j * Math.PI) / 7;
          box(
            rubber,
            [
              x,
              0.69 + 0.562 * Math.cos(angle),
              t * (0.908 + 0.562 * Math.sin(angle)),
            ],
            [1.164, 0.173, 0.218],
            0.019,
            [t * angle, 0, 0],
          );
        }
      for (let j = -1; j <= 1; j++)
        hub(x + s * 0.574, 0.675, j * 0.808, 0.384, s);
      box(trim, [x, 1.256, 1.112], [0.827, 0.158, 0.091], 0.023);
      box(shell, [x + s * 0.565, 1.228, 0], [0.269, 0.463, 2.357], 0.101);
      box(trim, [x + s * 0.708, 1.236, 0.34], [0.032, 0.151, 1.137], 0.012);
    } else {
      box(gunmetal, [x, 1.717, -0.059], [0.638, 0.658, 0.715], 0.093);
      hub(x + s * 0.338, 1.724, -0.081, 0.271, s);
      drum(steel, [x, 1.292, 0.05], 0.342, 0.835, 'x');
      hub(x + s * 0.431, 1.298, 0.042, 0.326, s);
      box(dark, [x, 0.978, -0.023], [0.684, 1.063, 0.614], 0.096);
      plate(
        b ? gunmetal : shell,
        [x, 1.028, 0.273],
        [
          [-0.329, 0.404],
          [0.329, 0.404],
          [0.389, -0.318],
          [0.279, -0.427],
          [-0.279, -0.427],
          [-0.389, -0.318],
        ],
        0.47,
        0.076,
      );
      box(b ? shell : trim, [x, 1.305, 0.629], [0.588, 0.181, 0.18], 0.047);
      if (b) {
        for (const t of sides) {
          rod(
            steel,
            [x + t * 0.278, 1.293, 0.653],
            [x + t * 0.278, 0.53, 0.653],
            0.068,
          );
          rod(
            trim,
            [x + t * 0.278, 0.938, 0.653],
            [x + t * 0.278, 0.543, 0.653],
            0.106,
          );
        }
      } else {
        for (let j = 0; j < 3; j++)
          box(
            gunmetal,
            [x, 1.077 - j * 0.095, 0.585],
            [0.36, 0.05, 0.068],
            0.014,
          );
        for (const t of sides) fastener(x + t * 0.279, 0.827, 0.59);
      }
      const w = b ? 1.231 : 1.09;
      box(rubber, [x, 0.152, 0.161], [w, 0.287, 1.67], 0.103);
      box(gunmetal, [x, 0.269, 0.161], [w + 0.026, 0.16, 1.688], 0.052);
      box(shell, [x, 0.439, 0.123], [w - 0.098, 0.375, 1.431], 0.124);
      box(
        shell,
        [x, 0.432, 0.701],
        [w - 0.049, 0.31, 0.672],
        0.086,
        [0.128, 0, 0],
      );
      box(trim, [x, 0.425, 1.029], [0.564, 0.081, 0.044], 0.013);
      for (const t of sides) fastener(x + t * 0.366, 0.42, 1.037);
      for (let j = 0; j < 4; j++)
        box(
          rubber,
          [x, 0.079, 0.792 - j * 0.382],
          [w + 0.021, 0.122, 0.162],
          0.023,
        );
    }
    end();
  }
  function separate(amount: number) {
    for (const { group, offset } of modules)
      group.position.set(...offset).multiplyScalar(amount);
  }
  function dispose() {
    model.traverse((obj) => {
      if (obj instanceof T.Mesh) obj.geometry.dispose();
    });
    for (const mat of materials) mat.dispose();
    for (const texture of labels) texture.dispose();
  }
  return { model, separate, dispose };
}
