import Phaser from 'phaser';
import {
  makePlayerTextures,
  posePlayer,
  PLAYER_DENSITY,
  STRIDE_FRAMES,
} from './player';
import {
  isInteractionKey,
  ownsKeyboard,
  shouldCaptureWorldKey,
} from './keyboard';
import type { ExplorerDirection } from './jointed-player';
import {
  cameraProjection,
  sceneViewTop,
  unproject,
  facingFor,
  followRoute,
  hitNode,
  stillTap,
  type Press,
} from './movement';
import { drawGantry } from './gantry';
import { SCENES, getScene, ARCHIVE_GANTRY } from './registry';
import { clearSegment, findRoute, nearestFloor, slideMove } from './navigation';
import { distance } from './geometry';
import { getDiscovery } from './discoveries';
import { makeArcadeTexture } from './arcade-cabinet';
import { createScenePrefetcher } from './prefetch';
import type {
  GameHandle,
  InteractionNode,
  Point,
  WorldAction,
  WorldSnapshot,
  WorldProjection,
} from './types';

const SAVE_KEY = 'mecha-archive-world-v1';
export function createWorld(
  parent: HTMLElement,
  callbacks: {
    onAction(action: WorldAction): void;
    onScene(id: string): void;
    onNear(node: InteractionNode | null): void;
    onState(state: WorldSnapshot): void;
    onProjection?(view: WorldProjection): void;
    onReady(): void;
    onLoading(sceneId: string): void;
    onError(message: string): void;
    onNotice(message: string): void;
  },
): GameHandle {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches,
    paused = false,
    destroyed = false,
    transitioning = false;
  let input = { x: 0, y: 0 },
    active: ArchiveScene | undefined,
    near: InteractionNode | null = null;
  const held = new Set<string>();
  let press: (Press & { point: Point; node?: InteractionNode }) | undefined;
  let projection: WorldProjection | undefined;
  const prefetchScene = createScenePrefetcher();
  let transitionTimer: ReturnType<typeof setTimeout> | undefined,
    finishTransition: (() => void) | undefined;
  // The legacy exploration field is retained only for old save compatibility. It never gates content or travel.
  let state: WorldSnapshot = {
    exploration: { intake: 0, outlet: 0, bridge: false, lift: false },
    sceneId: 'hub',
    layoutVersion: getScene('hub').layoutVersion,
    position: { ...getScene('hub').spawnPoints.default },
    armorOpen: false,
    visited: [],
    discoveries: [],
    games: {},
  };
  try {
    const old = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (old && SCENES.some((s) => s.id === old.sceneId)) {
      const def = getScene(old.sceneId),
        nodes = new Set(SCENES.flatMap((s) => s.nodes.map((n) => n.id)));
      state = {
        ...state,
        sceneId: def.id,
        layoutVersion: def.layoutVersion,
        // A retouched walkway may have moved slightly beneath an existing
        // save. Keep the exact feet when valid and recover nearby if possible.
        position: (old.layoutVersion === def.layoutVersion && old.position
          ? nearestFloor(
              { x: old.position.x, y: old.position.y },
              48,
              def.walkable,
              def.obstacles,
            )
          : null) ?? { ...def.spawnPoints.default },
        visited: Array.isArray(old.visited)
          ? old.visited.filter((id: string) => nodes.has(id))
          : [],
        discoveries: Array.isArray(old.discoveries)
          ? old.discoveries.filter(
              (id: string) => !!getDiscovery(id) || id === 'maintenance-cat',
            )
          : [],
        games: Object.fromEntries(
          Object.entries(old.games ?? {}).filter(
            ([id, v]) =>
              ['circuit', 'memory'].includes(id) &&
              typeof v === 'number' &&
              v > 0,
          ),
        ),
        armorOpen: old.armorOpen === true,
      };
    }
  } catch {}
  if (state.sceneId === 'vault') {
    state.sceneId = 'undergraduate';
    state.position = {
      ...getScene('undergraduate').spawnPoints['private-door'],
    };
  }
  const snapshot = () => ({
    ...state,
    position: { ...state.position },
    visited: [...state.visited],
    games: { ...state.games },
  });
  const save = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {}
    callbacks.onState(snapshot());
  };
  function activate(scene: ArchiveScene) {
    active = scene;
    projection = undefined;
  }
  class ArchiveScene extends Phaser.Scene {
    avatar!: Phaser.GameObjects.Sprite;
    shadow!: Phaser.GameObjects.Ellipse;
    lamps: Phaser.GameObjects.Image[] = [];
    roomLights: { image: Phaser.GameObjects.Image; strength: number }[] = [];
    hoveredNodeId: string | null = null;
    destination?: Phaser.GameObjects.Ellipse;
    route: Point[] = [];
    targetNode?: InteractionNode;
    interactOnArrival = true;
    velocity = { x: 0, y: 0 };
    travelled = 0;
    facing: ExplorerDirection = 2;
    lastSave = 0;
    checkedPosition?: Point;
    nextPrefetch = 0;
    wasMoving = false;
    failed = false;
    constructor() {
      super('archive');
    }
    preload() {
      this.failed = false;
      const def = getScene(state.sceneId),
        key = `world:${def.art}`;
      if (!this.textures.exists(key)) this.load.image(key, def.art);
      this.load.tilemapTiledJSON(`map-${def.id}`, `/maps/${def.id}.json`);
      const failure = () => {
        this.failed = true;
        transitioning = false;
        finishTransition = undefined;
        callbacks.onError('机甲画面暂时无法载入，你仍可打开文章和作品。');
      };
      this.load.on('loaderror', failure);
      this.load.once('complete', () => this.load.off('loaderror', failure));
    }
    create() {
      if (this.failed) {
        active = undefined;
        return;
      }
      activate(this);
      const def = getScene(state.sceneId),
        key = `world:${def.art}`;
      this.route = [];
      this.targetNode = undefined;
      this.velocity = { x: 0, y: 0 };
      this.travelled = 0;
      this.checkedPosition = undefined;
      this.nextPrefetch = 0;
      this.wasMoving = false;
      this.lamps = [];
      this.roomLights = [];
      this.hoveredNodeId = null;
      const texture = this.textures.get(key),
        source = texture.getSourceImage();
      if (def.frame !== undefined && !texture.has(`cabin-${def.frame}`)) {
        const rowHeight = Math.floor(source.height / 3);
        texture.add(
          `cabin-${def.frame}`,
          0,
          0,
          def.frame * rowHeight,
          source.width,
          rowHeight,
        );
      }
      this.add
        .image(
          0,
          0,
          key,
          def.frame === undefined ? undefined : `cabin-${def.frame}`,
        )
        .setOrigin(0)
        .setDisplaySize(def.width, def.height)
        .setDepth(0);
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.createLightTexture();
      for (const light of def.lighting ?? []) {
        const image = this.add
          .image(light.x, light.y, 'archive-light')
          .setDisplaySize(light.radius * 2, light.radius * 2)
          .setTint(light.color)
          .setAlpha(light.strength)
          .setDepth(1)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.roomLights.push({ image, strength: light.strength });
      }
      this.createSpatialLayers(key, def.frame);
      for (const fixture of def.fixtures ?? []) {
        if (fixture.kind === 'arcade-cabinet')
          this.add
            .image(fixture.x, fixture.y, makeArcadeTexture(this))
            .setOrigin(0.5, 1)
            .setDisplaySize(fixture.width, fixture.height)
            .setDepth(fixture.y - 2);
      }
      makePlayerTextures(this);
      this.shadow = this.add
        .ellipse(state.position.x, state.position.y + 1, 27, 8, 0x070e12, 0.55)
        .setScale((def.playerScale ?? 0.43) / 0.43)
        .setDepth(state.position.y - 1);
      this.avatar = this.add
        .sprite(state.position.x, state.position.y, 'explorer', 'idle-2')
        .setOrigin(0.5, 166 / 176)
        .setScale((def.playerScale ?? 0.43) / PLAYER_DENSITY)
        .setDepth(state.position.y);
      posePlayer(this.avatar, this.facing, -1);
      this.destination = this.add
        .ellipse(0, 0, 24, 10)
        .setStrokeStyle(1, 0xedc78e, 0.75)
        .setDepth(2)
        .setVisible(false);
      def.nodes.forEach((n) => {
        const point = n.effectPoint ?? { x: n.x, y: n.y - 4 };
        const lamp = this.add
          .image(point.x, point.y, 'archive-light')
          .setDisplaySize(n.effectPoint ? 58 : 34, n.effectPoint ? 42 : 12)
          .setTint(state.visited.includes(n.id) ? 0x8acbc1 : 0xf2bb79)
          .setAlpha(n.hidden ? 0 : 0.18)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(n.effectPoint ? 799 : 2);
        this.lamps.push(lamp);
        if (
          n.action.type === 'discover' &&
          state.discoveries.includes(n.action.discovery)
        )
          this.discoveryFeedback(n, false);
      });
      // Publish the rendered view, after Phaser clamps its scroll and updates
      // worldView. Reading it in update() lags the canvas by one frame.
      const camera = this.cameras.main;
      const project = () => this.project();
      const configure = () => this.configureCamera();
      camera.on('postrender', project);
      this.configureCamera();
      this.resetInput();
      this.scale.on('resize', configure);
      this.events.once('shutdown', () => {
        this.scale.off('resize', configure);
        camera.off('postrender', project);
        held.clear();
        press = undefined;
        this.cache.tilemap.remove(`map-${def.id}`);
        if (getScene(state.sceneId).art !== def.art) this.textures.remove(key);
        active = undefined;
      });
      callbacks.onScene(def.id);
      callbacks.onNear(null);
      near = null;
      callbacks.onError('');
      save();
      transitioning = true;
      let arrived = false;
      const arrive = () => {
        if (arrived || destroyed) return;
        arrived = true;
        transitioning = false;
        finishTransition = undefined;
        this.resetInput();
        callbacks.onReady();
        if (paused) this.scene.pause();
      };
      if (!reduced) {
        this.cameras.main.once('camerafadeincomplete', arrive);
        finishTransition = () => {
          this.cameras.main.resetFX();
          arrive();
        };
        this.cameras.main.fadeIn(420, 20, 27, 32);
      } else arrive();
    }
    createLightTexture() {
      if (this.textures.exists('archive-light')) return;
      const texture = this.textures.createCanvas('archive-light', 128, 128)!;
      const ctx = texture.context,
        gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(255,255,255,0.75)');
      gradient.addColorStop(0.2, 'rgba(255,255,255,0.35)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      texture.refresh();
    }
    discoveryFeedback(node: InteractionNode, animate: boolean) {
      if (node.action.type !== 'discover') return;
      const discovery = getDiscovery(node.action.discovery);
      if (!discovery) return;
      const point = node.effectPoint ?? { x: node.x, y: node.y - 45 };
      const name = `discovery:${node.id}`;
      if (!this.children.getByName(name))
        this.add
          .circle(point.x, point.y, 2.5, discovery.color, 0.8)
          .setName(name)
          .setDepth(800);
      if (!animate || reduced) return;
      for (let i = 0; i < 2; i++) {
        const ring = this.add
          .circle(point.x, point.y, 5)
          .setStrokeStyle(1, discovery.color, 0.8)
          .setDepth(800);
        this.tweens.add({
          targets: ring,
          scale: 5,
          alpha: 0,
          duration: 1200,
          delay: i * 280,
          ease: 'Sine.easeOut',
          onComplete: () => ring.destroy(),
        });
      }
    }
    resetInput() {
      this.route = [];
      this.targetNode = undefined;
      this.velocity = { x: 0, y: 0 };
      input = { x: 0, y: 0 };
      this.destination?.setVisible(false);
      if (this.avatar?.active) posePlayer(this.avatar, this.facing, -1);
      held.clear();
      press = undefined;
      this.wasMoving = false;
    }
    project() {
      if (destroyed || active !== this) return;
      const cam = this.cameras.main,
        view = cam.worldView;
      const scale = this.scale.displaySize.width / view.width;
      if (!Number.isFinite(scale) || scale <= 0) return;
      const next = cameraProjection(
        view.x,
        view.y,
        scale,
        this.wasMoving || !!this.route.length,
        this.targetNode?.id ?? null,
      );
      if (
        projection &&
        next.left === projection.left &&
        next.top === projection.top &&
        next.scale === projection.scale &&
        next.moving === projection.moving &&
        next.targetId === projection.targetId
      )
        return;
      projection = next;
      callbacks.onProjection?.(next);
    }
    createSpatialLayers(key: string, frame?: number) {
      const def = getScene(state.sceneId);
      // Occlusion uses the same unmodified artwork; its furniture is redrawn over a passerby.
      (def.foreground ?? []).forEach((layer, index) => {
        const x = Math.floor(Math.min(...layer.outline.map((p) => p[0]))),
          y = Math.floor(Math.min(...layer.outline.map((p) => p[1])));
        const w = Math.ceil(Math.max(...layer.outline.map((p) => p[0]))) - x,
          h = Math.ceil(Math.max(...layer.outline.map((p) => p[1]))) - y;
        const source = this.textures
          .get(key)
          .getSourceImage() as HTMLImageElement;
        const frameHeight =
          frame === undefined ? source.height : Math.floor(source.height / 3);
        const sx = source.width / def.width,
          sy = frameHeight / def.height;
        const textureKey = `foreground:${def.id}:${index}`,
          cut = this.textures.createCanvas(
            textureKey,
            Math.ceil(w * sx),
            Math.ceil(h * sy),
          )!;
        const ctx = cut.context;
        ctx.save();
        // Use the actual integral cut dimensions on both axes. Rounding only
        // the backing store leaves a transparent seam against the source art.
        ctx.scale(cut.width / w, cut.height / h);
        ctx.beginPath();
        layer.outline.forEach(([px, py], i) =>
          i ? ctx.lineTo(px - x, py - y) : ctx.moveTo(px - x, py - y),
        );
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(
          source,
          x * sx,
          y * sy + (frame ?? 0) * frameHeight,
          w * sx,
          h * sy,
          0,
          0,
          w,
          h,
        );
        ctx.restore();
        cut.setFilter(Phaser.Textures.FilterMode.LINEAR);
        cut.refresh();
        this.add
          .image(x, y, textureKey)
          .setOrigin(0)
          .setDisplaySize(w, h)
          .setDepth(layer.depth);
        this.events.once('shutdown', () => this.textures.remove(textureKey));
      });
      if (def.id === 'hub') drawGantry(this, ARCHIVE_GANTRY);
    }
    canInteract(n: InteractionNode) {
      const def = getScene(state.sceneId);
      return (
        distance(state.position, n) < (n.radius ?? 45) &&
        clearSegment(state.position, n, def.walkable, def.obstacles)
      );
    }
    walk(point: Point, node?: InteractionNode, interactOnArrival = true) {
      if (paused || transitioning) return;
      if (node && interactOnArrival && this.canInteract(node)) {
        perform(node);
        return;
      }
      const def = getScene(state.sceneId),
        route = findRoute(state.position, point, def.walkable, def.obstacles);
      if (!route) {
        callbacks.onNotice('这里暂时走不到，请点栈道或附近的入口。');
        return;
      }
      this.resetInput();
      this.route = route;
      this.targetNode = node;
      this.interactOnArrival = interactOnArrival;
      this.destination?.setPosition(point.x, point.y).setVisible(true);
    }
    configureCamera() {
      press = undefined;
      const def = getScene(state.sceneId),
        camera = this.cameras.main;
      // Cover the viewport, with two-axis tracking on narrow displays. Avoid pixelated magnification.
      const zoom = Math.max(
        this.scale.width / def.width,
        this.scale.height / def.height,
      );
      camera
        .setZoom(zoom)
        .setBounds(0, 0, def.width, def.height)
        .setRoundPixels(false)
        .setBackgroundColor('#0c1820');
      const target = this.cameraTarget();
      camera.centerOn(target.x, target.y);
    }
    cameraTarget() {
      const def = getScene(state.sceneId),
        camera = this.cameras.main,
        halfW = this.scale.width / camera.zoom / 2,
        halfH = this.scale.height / camera.zoom / 2;
      return {
        x: Phaser.Math.Clamp(state.position.x, halfW, def.width - halfW),
        y: halfH + sceneViewTop(state.position.y, 2 * halfH, def.height),
      };
    }
    update(time: number, delta: number) {
      if (this.failed || !this.avatar?.active || paused || transitioning)
        return;
      const def = getScene(state.sceneId),
        dt = Math.max(0, Math.min(delta, 80)) / 1000,
        previous = state.position;
      if (!ownsKeyboard(document.activeElement)) held.clear();
      const down = (a: string, b: string) => Number(held.has(a) || held.has(b));
      const dx =
        input.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
      const dy = input.y + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp');
      const magnitude = Math.hypot(dx, dy);
      if (magnitude && this.route.length) {
        this.route = [];
        this.targetNode = undefined;
        this.destination?.setVisible(false);
      }
      const scale = def.playerScale ?? 0.43;
      const sprint = held.has('ShiftLeft') || held.has('ShiftRight');
      const speed = (sprint ? 285 : this.route.length ? 245 : 200) * scale;
      let travelled = 0;
      if (this.route.length) {
        const next = followRoute(previous, this.route, speed * dt);
        state.position = next.position;
        travelled = next.travelled;
        if (!this.route.length) this.destination?.setVisible(false);
      } else if (magnitude || this.velocity.x || this.velocity.y) {
        const factor = speed / Math.max(1, magnitude);
        const ease = 1 - Math.exp(-dt * (magnitude ? 22 : 36));
        this.velocity.x += (dx * factor - this.velocity.x) * ease;
        this.velocity.y += (dy * factor - this.velocity.y) * ease;
        if (!magnitude && Math.hypot(this.velocity.x, this.velocity.y) < 1)
          this.velocity = { x: 0, y: 0 };
        state.position = slideMove(
          previous,
          { x: this.velocity.x * dt, y: this.velocity.y * dt },
          def.walkable,
          def.obstacles,
        );
        travelled = distance(previous, state.position);
        if (!travelled) this.velocity = { x: 0, y: 0 };
      }
      const walking = travelled > 1e-6;
      if (walking) {
        this.facing = facingFor(
          state.position.x - previous.x,
          state.position.y - previous.y,
          this.facing,
        );
        // The planted foot travels 64 source pixels in half a stride.
        this.travelled += travelled;
        this.avatar
          .setPosition(state.position.x, state.position.y)
          .setDepth(state.position.y);
        this.shadow
          .setPosition(state.position.x, state.position.y + 1)
          .setDepth(state.position.y - 1);
      }
      const frame = Math.floor(
        ((this.travelled / (128 * scale)) % 1) * STRIDE_FRAMES,
      );
      posePlayer(this.avatar, this.facing, walking ? frame : -1);
      const camera = this.cameras.main,
        targetCamera = this.cameraTarget();
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 9);
      const settle = (current: number, target: number) =>
        Math.abs(current - target) * camera.zoom < 0.05
          ? target
          : current + (target - current) * ease;
      const cx = settle(camera.midPoint.x, targetCamera.x),
        cy = settle(camera.midPoint.y, targetCamera.y);
      if (cx !== camera.midPoint.x || cy !== camera.midPoint.y)
        camera.centerOn(cx, cy);
      if (
        this.targetNode &&
        this.interactOnArrival &&
        this.canInteract(this.targetNode)
      ) {
        perform(this.targetNode);
        return;
      }
      if (!this.route.length) this.targetNode = undefined;
      const changed = this.checkedPosition !== state.position;
      const warm = time >= this.nextPrefetch;
      if (warm) this.nextPrefetch = time + 500;
      this.checkedPosition = state.position;
      let candidate: InteractionNode | null = changed ? null : near,
        min = Infinity;
      def.nodes.forEach((n, i) => {
        const gap = distance(n, state.position);
        // Warm the next room while the player is still a few steps from its door.
        const door = n.action.type === 'enter-scene' ? n.action.sceneId : '';
        if (
          warm &&
          door &&
          gap < (n.radius ?? 45) * 4 &&
          SCENES.some((scene) => scene.id === door)
        )
          prefetchScene(getScene(door));
        if (changed && gap < min && this.canInteract(n)) {
          candidate = n;
          min = gap;
        }
        const focused =
          this.hoveredNodeId === n.id || this.targetNode?.id === n.id;
        const alpha = focused
          ? 0.8
          : gap < (n.radius ?? 45)
            ? 0.55
            : n.hidden
              ? 0
              : 0.16;
        this.lamps[i].setAlpha(
          Phaser.Math.Linear(
            this.lamps[i].alpha,
            alpha,
            reduced ? 1 : 1 - Math.exp(-dt * 9),
          ),
        );
      });
      this.roomLights.forEach(({ image, strength }, i) =>
        image.setAlpha(
          strength *
            (reduced ? 1 : 1 + Math.sin(time / 1900 + i * 2) * 0.08) *
            (def.id === 'graduate' && state.games.circuit ? 1.35 : 1),
        ),
      );
      if ((candidate as InteractionNode | null)?.id !== near?.id) {
        near = candidate;
        callbacks.onNear(near);
      }
      if (
        (walking && time - this.lastSave > 1000) ||
        (!walking && this.wasMoving)
      ) {
        this.lastSave = time;
        save();
      }
      this.wasMoving = walking;
    }
  }

  function perform(n: InteractionNode) {
    if (paused || transitioning || !active?.canInteract(n)) return;
    active.resetInput();
    if (n.effectPoint) {
      const dx = n.effectPoint.x - state.position.x,
        dy = n.effectPoint.y - state.position.y;
      active.facing = facingFor(dx, dy, active.facing);
      posePlayer(active.avatar, active.facing, -1);
    }
    if (!state.visited.includes(n.id)) state.visited.push(n.id);
    const index = getScene(state.sceneId).nodes.findIndex(
      (node) => node.id === n.id,
    );
    active.lamps[index]?.setTint(0x8acbc1);
    save();
    if (n.action.type === 'enter-scene') {
      enter(n.action.sceneId, n.action.spawnId);
      return;
    }
    if (n.action.type === 'inspect') {
      callbacks.onNotice(n.action.text);
      return;
    }
    if (n.action.type === 'discover') {
      const first = !state.discoveries.includes(n.action.discovery);
      if (first) state.discoveries.push(n.action.discovery);
      save();
      active.discoveryFeedback(n, first);
      const discovery = getDiscovery(n.action.discovery);
      if (discovery)
        callbacks.onNotice(first ? discovery.text : discovery.again);
      return;
    }
    callbacks.onAction(n.action);
  }
  function enter(id: string, spawnId = 'default') {
    if (destroyed || transitioning || !SCENES.some((s) => s.id === id)) return;
    const def = getScene(id),
      spawn = def.spawnPoints[spawnId];
    if (!spawn) return;
    transitioning = true;
    callbacks.onLoading(id);
    active?.resetInput();
    callbacks.onNear(null);
    near = null;
    const finish = () => {
      if (destroyed || !transitioning) return;
      if (transitionTimer) clearTimeout(transitionTimer);
      transitionTimer = undefined;
      finishTransition = undefined;
      state.sceneId = id;
      state.layoutVersion = def.layoutVersion;
      state.position = { ...spawn };
      save();
      game.scene.start('archive');
    };
    finishTransition = finish;
    if (!reduced && active) {
      active.cameras.main.fadeOut(320, 20, 27, 32);
      transitionTimer = setTimeout(finish, 330);
    } else finish();
  }
  // Render at display density without changing world coordinates. FIT keeps
  // the aspect ratio. Both DOM labels and pointer taps use the rendered view.
  const viewport = () => {
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    const density = Math.max(
      1,
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(4_000_000 / (width * height)),
      ),
    );
    return {
      width: Math.round(width * density),
      height: Math.round(height * density),
    };
  };
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    ...viewport(),
    backgroundColor: '#202e35',
    pixelArt: false,
    antialias: true,
    roundPixels: false,
    // The mount already matches the aspect ratio. Auto-centering reads the
    // previous DOM size during orientation changes, offsetting taps and labels.
    scale: { mode: Phaser.Scale.FIT },
    scene: [ArchiveScene],
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    fps: { target: 60 },
    banner: false,
  });
  const resize = () => {
    if (destroyed || !game.isBooted || !game.canvas) return;
    const { width, height } = viewport();
    game.scale.getParentBounds();
    if (game.scale.width !== width || game.scale.height !== height)
      game.scale.setGameSize(width, height);
    else game.scale.refresh();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(parent);
  window.addEventListener('resize', resize);
  const blur = () => {
    active?.resetInput();
    input = { x: 0, y: 0 };
    save();
  };
  const keyGuard = (e: KeyboardEvent) => {
    if (paused || destroyed || !active) return;
    const interact = isInteractionKey(e);
    const capture = shouldCaptureWorldKey(e);
    if (capture || interact) e.preventDefault();
    if (interact) {
      if (transitioning) finishTransition?.();
      else if (near) perform(near);
      return;
    }
    if (
      transitioning ||
      (!capture && e.defaultPrevented) ||
      !ownsKeyboard(e.target) ||
      e.isComposing ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    )
      held.add(e.code);
  };
  const keyUp = (e: KeyboardEvent) => {
    held.delete(e.code);
  };
  const locate = (e: PointerEvent) => {
    if (!projection || !active || paused || transitioning || destroyed) return;
    const box = game.canvas.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    if (x < 0 || y < 0 || x > box.width || y > box.height) return;
    const point = unproject(projection, x, y);
    return {
      point,
      node: hitNode(
        getScene(state.sceneId).nodes,
        point,
        projection.scale,
        e.pointerType !== 'mouse',
      ),
    };
  };
  const down = (e: PointerEvent) => {
    press = undefined;
    if (e.target !== game.canvas || !e.isPrimary || e.button !== 0) return;
    const hit = locate(e);
    if (!hit) return;
    parent.focus({ preventScroll: true });
    game.canvas.setPointerCapture(e.pointerId);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
      touch: e.pointerType !== 'mouse',
      ...hit,
    };
  };
  const move = (e: PointerEvent) => {
    if (press?.id === e.pointerId && !stillTap(press, e)) press = undefined;
    if (active && e.pointerType === 'mouse') {
      active.hoveredNodeId = locate(e)?.node?.id ?? null;
      game.canvas.style.cursor = active.hoveredNodeId ? 'pointer' : '';
    }
  };
  const leave = () => {
    if (active) active.hoveredNodeId = null;
  };
  const cancel = () => {
    press = undefined;
  };
  const up = (e: PointerEvent) => {
    const start = press;
    press = undefined;
    if (!start || !stillTap(start, e) || !projection || !active || !locate(e))
      return;
    // Use the target under the finger at press time even if tracking moved
    // the camera before release. Dragging out and back already cancelled it.
    if (start.node) {
      active.walk(start.node, start.node);
      return;
    }
    const def = getScene(state.sceneId);
    const goal = nearestFloor(
      start.point,
      (start.touch ? 22 : 10) / projection.scale,
      def.walkable,
      def.obstacles,
    );
    if (goal) active.walk(goal);
  };
  const events = new AbortController();
  const { signal } = events;
  window.addEventListener('pointerdown', down, { signal, capture: true });
  parent.addEventListener('pointermove', move, { signal });
  parent.addEventListener('pointerleave', leave, { signal });
  parent.addEventListener('pointerup', up, { signal });
  parent.addEventListener('pointercancel', cancel, { signal });
  parent.addEventListener('lostpointercapture', cancel, { signal });
  window.addEventListener('keyup', keyUp, { signal });
  const visibility = () => {
    if (document.hidden) blur();
  };
  const changeMotion = () => {
    reduced = motion.matches;
    if (reduced) finishTransition?.();
  };
  window.addEventListener('blur', blur);
  window.addEventListener('keydown', keyGuard);
  document.addEventListener('visibilitychange', visibility);
  motion.addEventListener('change', changeMotion);
  return {
    destroy() {
      destroyed = true;
      events.abort();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      if (transitionTimer) clearTimeout(transitionTimer);
      save();
      window.removeEventListener('blur', blur);
      window.removeEventListener('keydown', keyGuard);
      document.removeEventListener('visibilitychange', visibility);
      motion.removeEventListener('change', changeMotion);
      game.destroy(true);
    },
    pause(value) {
      if (paused === value) return;
      paused = value;
      active?.resetInput();
      if (active && !transitioning) {
        if (value) active.scene.pause();
        else active.scene.resume();
      }
      save();
    },
    enter,
    interact() {
      if (near) perform(near);
    },
    setDirection(v: Point) {
      if (!paused && !transitioning) input = { x: v.x, y: v.y };
    },
    snapshot,
    skip() {
      finishTransition?.();
    },
    completeGame(id, moves) {
      if (!Number.isFinite(moves) || moves <= 0) return;
      state.games[id] = Math.min(state.games[id] ?? Infinity, moves);
      save();
      callbacks.onNotice('备用回路接通了，工坊又多了一点光。');
    },
    cancelWalk() {
      if (!active || transitioning) return;
      active.resetInput();
      save();
    },
    walkTo(id, interactOnArrival = true) {
      if (paused || transitioning) return;
      const n = getScene(state.sceneId).nodes.find((n) => n.id === id);
      if (n) active?.walk(n, n, interactOnArrival);
      else callbacks.onNotice('先回到维修通道，就能找到这道舱门。');
    },
  };
}
