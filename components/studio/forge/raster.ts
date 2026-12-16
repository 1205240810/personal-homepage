import {
  Mesh,
  Matrix4,
  Vector3,
  type Group,
  type OrthographicCamera,
  type MeshStandardMaterial,
} from 'three';

// A small orthographic depth buffer for browsers without WebGL 2. Uses the
// exact same geometry, poses, normal vectors and decals as the lit renderer.
export function paintGeometry(
  canvas: HTMLCanvasElement,
  camera: OrthographicCamera,
  model: Group,
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const w = canvas.width,
    h = canvas.height,
    output = context.createImageData(w, h),
    rgb = output.data;
  const depth = new Float32Array(w * h).fill(Infinity);
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3();
  camera.updateMatrixWorld();
  model.updateMatrixWorld();
  const view = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const key = new Vector3(-0.42, 0.81, 0.47).normalize(),
    eye = new Vector3(0, 0, 1).transformDirection(camera.matrixWorld);
  const half = key.clone().add(eye).normalize();
  const meshes: Mesh[] = [];
  model.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  meshes.sort(
    (l, r) =>
      Number((l.material as MeshStandardMaterial).transparent) -
      Number((r.material as MeshStandardMaterial).transparent),
  );
  for (const mesh of meshes) {
    const mat = mesh.material as MeshStandardMaterial;
    const { position, normal, uv } = mesh.geometry.attributes;
    const index = mesh.geometry.index;
    const transform = new Matrix4().multiplyMatrices(view, mesh.matrixWorld);
    const color = mat.color.clone().convertLinearToSRGB(),
      bright = mat.emissiveIntensity > 1;
    const texture = mat.map?.image as HTMLCanvasElement | undefined;
    const pixels = texture
      ?.getContext('2d')
      ?.getImageData(0, 0, texture.width, texture.height);
    function project(v: Vector3, i: number) {
      v.fromBufferAttribute(position, i).applyMatrix4(transform);
      v.x = (v.x + 1) * w * 0.5;
      v.y = (1 - v.y) * h * 0.5;
    }
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      const ia = index?.getX(i) ?? i,
        ib = index?.getX(i + 1) ?? i + 1,
        ic = index?.getX(i + 2) ?? i + 2;
      project(a, ia);
      project(b, ib);
      project(c, ic);
      const abx = b.x - a.x,
        aby = b.y - a.y,
        acx = c.x - a.x,
        acy = c.y - a.y,
        det = abx * acy - aby * acx;
      if (det >= -0.00001) continue;
      const l = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))),
        r = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const t = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))),
        bottom = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      n.fromBufferAttribute(normal, ia).transformDirection(mesh.matrixWorld);
      const intensity = bright
        ? 1.17
        : 0.68 + 0.38 * Math.max(0, n.dot(key)) + 0.085 * n.y;
      const shine = bright
        ? 15
        : Math.pow(Math.max(0, n.dot(half)), 8 + 32 * (1 - mat.roughness)) *
            (28 + mat.metalness * 68) +
          8 * (1 - Math.max(0, n.dot(eye)));
      const red = color.r * intensity * 255 + shine,
        green = color.g * intensity * 255 + shine,
        blue = color.b * intensity * 255 + shine + 3;
      for (let y = t; y <= bottom; y++) {
        for (let x = l; x <= r; x++) {
          const dx = x + 0.5 - a.x,
            dy = y + 0.5 - a.y,
            u = (dx * acy - dy * acx) / det,
            v = (abx * dy - aby * dx) / det;
          if (u < -0.000001 || v < -0.000001 || u + v > 1.000001) continue;
          const off = y * w + x,
            z = a.z + (b.z - a.z) * u + (c.z - a.z) * v;
          if (z >= depth[off]) continue;
          if (pixels) {
            const tx = Math.floor(
              (uv.getX(ia) * (1 - u - v) + uv.getX(ib) * u + uv.getX(ic) * v) *
                pixels.width,
            );
            const ty = Math.floor(
              (1 -
                uv.getY(ia) * (1 - u - v) -
                uv.getY(ib) * u -
                uv.getY(ic) * v) *
                pixels.height,
            );
            if (!pixels.data[(ty * pixels.width + tx) * 4 + 3]) continue;
          }
          depth[off] = z;
          const p = off * 4;
          rgb[p] = red;
          rgb[p + 1] = green;
          rgb[p + 2] = blue;
          rgb[p + 3] = 255;
        }
      }
    }
  }
  context.putImageData(output, 0, 0);
}
