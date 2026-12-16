import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { type Build } from '@/lib/studio/forge';
import { makeSurveyor } from './model';
import { composePoster } from './poster';
import { paintGeometry } from './raster';

const original = { yaw: -0.56, pitch: 0.225, zoom: 1 };
const clamp = T.MathUtils.clamp;
export function startStudio(element: HTMLElement, initial: Build) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
  let build = initial,
    unit = makeSurveyor(initial);
  scene.add(unit.model);
  const key = new T.DirectionalLight(0xffedd8, 2.35);
  key.position.set(-4, 10, 6);
  key.target.position.set(0, 2.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    near: 0.5,
    far: 23,
  });
  key.shadow.normalBias = 0.022;
  key.shadow.bias = -0.00038;
  key.shadow.radius = 2;
  const rim = new T.DirectionalLight(0xc2dcff, 2.4);
  rim.position.set(4, 5, -5);
  const fill = new T.HemisphereLight(0xe0f3ff, 0xeac29c, 0.76);
  scene.add(key, key.target, fill, rim);
  let canvas = document.createElement('canvas');
  let renderer: T.WebGLRenderer | undefined;
  let env: T.WebGLRenderTarget | undefined;
  try {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    if (gl) {
      renderer = new T.WebGLRenderer({
        canvas,
        context: gl,
        alpha: true,
        antialias: true,
      });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      const room = new RoomEnvironment(),
        pmrem = new T.PMREMGenerator(renderer);
      env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.62;
      room.dispose();
      pmrem.dispose();
    }
  } catch {
    env?.dispose();
    renderer?.dispose();
    renderer = undefined;
    canvas = document.createElement('canvas');
  }
  element.replaceChildren(canvas);
  element.dataset.engine = renderer ? 'webgl' : 'canvas';
  let frame = 0,
    posted = 0,
    angle = original.yaw,
    elevation = original.pitch,
    zoom = 1,
    separated = 0;
  let target = { ...original },
    explode = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const view = (
    canvas: HTMLCanvasElement,
    width: number,
    height: number,
    yaw = angle,
    pitch = elevation,
    scale = zoom,
    split = separated,
  ) => {
    const aspect = width / height;
    const half =
      Math.max(3.54 + split * 1.18, (3.1 + split * 1.04) / aspect) / scale;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    const pivot = 2.815;
    camera.position.set(
      Math.sin(yaw) * 18 * Math.cos(pitch),
      pivot + 18 * Math.sin(pitch),
      Math.cos(yaw) * 18 * Math.cos(pitch),
    );
    camera.lookAt(0, pivot, 0);
    camera.updateProjectionMatrix();
    unit.separate(split);
    if (renderer) {
      if (canvas.width !== width || canvas.height !== height)
        renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    } else {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      paintGeometry(canvas, camera, unit.model);
    }
  };
  function render() {
    frame = 0;
    const width = element.clientWidth,
      height = element.clientHeight;
    if (!width || !height) return;
    const now = performance.now(),
      elapsed = clamp(now - posted, 16, 64);
    posted = now;
    function ease(value: number, end: number) {
      return reduced.matches || !renderer || Math.abs(value - end) < 0.0008
        ? end
        : T.MathUtils.lerp(value, end, 1 - Math.exp(-elapsed / 69));
    }
    angle = ease(angle, target.yaw);
    elevation = ease(elevation, target.pitch);
    zoom = ease(zoom, target.zoom);
    separated = ease(separated, explode ? 1 : 0);
    const moving =
      angle !== target.yaw ||
      elevation !== target.pitch ||
      zoom !== target.zoom ||
      separated !== (explode ? 1 : 0);
    const dpr = Math.min(
      renderer ? (moving ? 1.3 : 2) : 1.35,
      devicePixelRatio || 1,
      1600 / Math.max(width, height),
    );
    view(
      canvas,
      Math.max(1, Math.round(width * dpr)),
      Math.max(1, Math.round(height * dpr)),
    );
    if (moving) invalidate();
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  const observer = new ResizeObserver(invalidate);
  observer.observe(element);
  function change(next: Build) {
    if (build === next) return;
    const fresh = makeSurveyor(next);
    scene.remove(unit.model);
    unit.dispose();
    unit = fresh;
    build = next;
    scene.add(unit.model);
    invalidate();
  }
  function turn(dx: number, dy: number) {
    target.yaw += dx;
    target.pitch = clamp(target.pitch + dy, -0.36, 1.03);
    invalidate();
  }
  function reset() {
    target = { ...original };
    angle =
      original.yaw +
      Math.atan2(
        Math.sin(angle - original.yaw),
        Math.cos(angle - original.yaw),
      );
    invalidate();
  }
  function poster() {
    try {
      return composePoster(
        build,
        document.documentElement.dataset.theme === 'tech',
        (yaw, w, h) => {
          // Draw immediately before the WebGL buffer is released by the browser.
          view(
            canvas,
            w,
            h,
            yaw ?? target.yaw,
            yaw === null ? target.pitch : 0.12,
            1,
            yaw === null && explode ? 1 : 0,
          );
          return canvas;
        },
      );
    } finally {
      invalidate();
    }
  }
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    scene.remove(unit.model);
    unit.dispose();
    env?.dispose();
    key.shadow.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextrestored', invalidate);
  render();
  return {
    change,
    turn,
    reset,
    poster,
    dispose,
    zoom(delta: number) {
      target.zoom = clamp(target.zoom + delta, 0.72, 1.45);
      invalidate();
    },
    split(next: boolean) {
      explode = next;
      invalidate();
    },
  };
}
