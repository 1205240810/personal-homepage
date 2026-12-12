import Phaser from 'phaser';
import { Explorer, preloadPlayer } from './player';
import {
  isInteractionKey,
  ownsKeyboard,
  shouldCaptureWorldKey,
} from './keyboard';
import {
  cameraProjection,
  sceneViewTop,
  unproject,
  Gait,
  stairDepth,
  landingDirection,
  followRoute,
  hitNode,
  stillTap,
  type Press,
} from './movement';
import { SCENES, getScene } from './registry';
import {
  clearSegment,
  stageRoute,
  nearestFloor,
  slideMove,
} from './navigation';
import { distance, insidePolygon } from './geometry';
import { DISCOVERIES, getDiscovery } from './discoveries';
import { createAtmosphere } from './atmosphere';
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
    onReady(awakening: boolean): void;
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
  // A new set of echoes queues one return performance. Loading an existing
  // save keeps the guardian lit, without replaying the whole arrival.
  let playAwakening = false;
  const prefetchScene = createScenePrefetcher();
  // Both sides of a room change pass through the same sky colour.
  let veil: [number, number, number] = [255, 242, 216];
  const skyTint = (id: string): [number, number, number] =>
    id === 'vault'
      ? [34, 39, 74]
      : id === 'undergraduate'
        ? [152, 129, 166]
        : id === 'graduate'
          ? [255, 217, 172]
          : [215, 239, 231];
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
    discoveries: [...state.discoveries],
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
    avatar!: Explorer;
    gait = new Gait();
    routeSpeed = 0;
    lamps: Phaser.GameObjects.Image[] = [];
    animateSky!: ReturnType<typeof createAtmosphere>;
    hoveredNodeId: string | null = null;
    destination?: Phaser.GameObjects.Ellipse;
    route: Point[] = [];
    guide!: Phaser.GameObjects.Graphics;
    approach = 1;
    lastTrail = 0;
    targetNode?: InteractionNode;
    interactOnArrival = true;
    velocity = { x: 0, y: 0 };
    lastSave = 0;
    checkedPosition?: Point;
    nextPrefetch = 0;
    wasMoving = false;
    failed = false;
    constructor() {
      super('archive');
    }
    preload() {
      preloadPlayer(this);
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
      this.approach = reduced ? 1 : 1.035;
      this.guide = this.add.graphics().setDepth(2);
      this.targetNode = undefined;
      this.velocity = { x: 0, y: 0 };
      this.gait = new Gait();
      this.routeSpeed = 0;
      this.checkedPosition = undefined;
      this.nextPrefetch = 0;
      this.wasMoving = false;
      this.lamps = [];

      this.hoveredNodeId = null;
      const texture = this.textures.get(key);
      this.add
        .image(0, 0, key)
        .setOrigin(0)
        .setDisplaySize(def.width, def.height)
        .setDepth(0);
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.createLightTexture();
      const awakening = def.id === 'hub' && playAwakening;
      this.animateSky = createAtmosphere(this, def, awakening && !reduced);
      if (def.id === 'hub') playAwakening = false;
      this.avatar = new Explorer(this, def.playerScale ?? 0.43);
      this.drawExplorer();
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
        this.approach = 1;
        this.configureCamera();
        this.resetInput();
        callbacks.onReady(awakening);
        if (awakening)
          callbacks.onNotice(
            '守望机甲亮起了眼睛。「收到。谢谢你把我的声音带回来。」',
          );
        if (paused) this.scene.pause();
      };
      if (!reduced) {
        this.cameras.main.once('camerafadeincomplete', arrive);
        finishTransition = () => {
          this.cameras.main.resetFX();
          arrive();
        };
        this.cameras.main.fadeIn(
          380,
          ...veil,
          (_camera: Phaser.Cameras.Scene2D.Camera, progress: number) => {
            this.approach = 1 + 0.035 * (1 - progress) ** 3;
            this.configureCamera();
          },
        );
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
    stairAt(point: Point) {
      return getScene(state.sceneId).stairs?.find((stair) =>
        insidePolygon(point, stair.outline),
      );
    }
    drawExplorer() {
      this.avatar.draw(
        state.position,
        this.gait.direction,
        this.gait.frame,
        !!this.stairAt(state.position),
      );
    }
    resetInput(preserveStride = false) {
      this.route = [];
      this.guide?.clear();
      this.targetNode = undefined;
      this.velocity = { x: 0, y: 0 };
      input = { x: 0, y: 0 };
      this.destination?.setVisible(false);
      if (!preserveStride) {
        this.routeSpeed = 0;
        this.gait.rest();
        if (this.avatar?.body.active) this.drawExplorer();
      }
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
        this.route.length > 0,
        this.targetNode?.id ?? null,
      );
      next.playerX = next.left + state.position.x * scale;
      next.playerY = next.top + state.position.y * scale;
      next.playerHeight =
        132 * (getScene(state.sceneId).playerScale ?? 0.5) * scale;
      if (
        projection &&
        next.playerX === projection.playerX &&
        next.playerY === projection.playerY &&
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
    canInteract(n: InteractionNode) {
      const def = getScene(state.sceneId);
      return (
        distance(state.position, n) < (n.radius ?? 45) &&
        clearSegment(state.position, n, def.walkable, def.obstacles)
      );
    }
    arrivedAt(n: InteractionNode) {
      // Keep the generous manual interaction radius for keyboard and touch
      // prompts. Automatic walks should visibly reach the object first.
      return distance(state.position, n) <= 4 && this.canInteract(n);
    }
    walk(point: Point, node?: InteractionNode, interactOnArrival = true) {
      if (paused || transitioning) return;
      if (node && interactOnArrival && this.arrivedAt(node)) {
        perform(node);
        return;
      }
      const def = getScene(state.sceneId),
        route = stageRoute(state.position, point, def);
      if (!route) {
        callbacks.onNotice('这里暂时走不到，请点台阶、平台或入口。');
        return;
      }
      this.resetInput(true);
      this.route = route;
      this.targetNode = node;
      this.interactOnArrival = interactOnArrival;
      this.destination?.setPosition(point.x, point.y).setVisible(true);
      this.drawTrail();
    }
    drawTrail() {
      const ink = this.guide.clear();
      // Sample backwards so the dots stay fixed to the floor as steps are taken.
      let offset = 18;
      for (let i = this.route.length - 1; i >= 0; i--) {
        const end = this.route[i],
          start = i ? this.route[i - 1] : state.position;
        const span = distance(start, end);
        while (offset < span) {
          const x = end.x + ((start.x - end.x) * offset) / span;
          const y = end.y + ((start.y - end.y) * offset) / span;
          ink.fillStyle(0xfffbed, 0.9).fillCircle(x, y, 3.8);
          ink.fillStyle(0xb65722, 0.83).fillCircle(x, y, 2.1);
          offset += 19;
        }
        offset -= span;
      }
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
        .setZoom(zoom * this.approach)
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
      if (this.failed || !this.avatar?.body.active || paused || transitioning)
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
        this.routeSpeed = 0;
        this.route = [];
        this.guide.clear();
        this.targetNode = undefined;
        this.destination?.setVisible(false);
      }
      const scale = def.playerScale ?? 0.43;
      const stair = this.stairAt(previous);
      const depth = stairDepth(stair);
      const sprint = held.has('ShiftLeft') || held.has('ShiftRight');
      let travelled = 0;
      if (this.route.length) {
        // Ease only the speed. Steering must stay on the validated route.
        const goal = this.route[0];
        const remaining =
          this.route.length === 1
            ? Math.hypot(goal.x - previous.x, (goal.y - previous.y) / depth) /
              scale
            : Infinity;
        const speed =
          Math.min(
            stair ? 164 : 288,
            Math.max(55, Math.sqrt(2 * 740 * remaining)),
          ) * scale;
        this.routeSpeed += (speed - this.routeSpeed) * (1 - Math.exp(-dt * 22));
        const next = followRoute(
          previous,
          this.route,
          this.routeSpeed * dt,
          depth,
        );
        state.position = next.position;
        travelled = next.travelled;
        if (!this.route.length || time - this.lastTrail >= 1000 / 24) {
          this.drawTrail();
          this.lastTrail = time;
        }
        if (!this.route.length) {
          this.routeSpeed = 0;
          this.destination?.setVisible(false);
        }
      } else if (magnitude || this.velocity.x || this.velocity.y) {
        // Keyboard diagonals align with the two axes of the architecture.
        // A touch stick points directly to the intended screen direction.
        const direction =
          input.x || input.y
            ? { x: dx, y: input.y / depth + dy - input.y }
            : landingDirection(
                previous,
                dx,
                dy,
                stair ? undefined : def.stairs,
              );
        const speed = (stair ? 164 : sprint ? 320 : 174) * scale;
        const factor =
          (speed * Math.min(1, magnitude)) /
          (Math.hypot(direction.x, direction.y) || 1);
        const ease = 1 - Math.exp(-dt * (magnitude ? 22 : 36));
        this.velocity.x += (direction.x * factor - this.velocity.x) * ease;
        this.velocity.y +=
          (direction.y * depth * factor - this.velocity.y) * ease;
        if (!magnitude && Math.hypot(this.velocity.x, this.velocity.y) < 1)
          this.velocity = { x: 0, y: 0 };
        state.position = slideMove(
          previous,
          { x: this.velocity.x * dt, y: this.velocity.y * dt },
          def.walkable,
          def.obstacles,
        );
        travelled = Math.hypot(
          state.position.x - previous.x,
          (state.position.y - previous.y) / depth,
        );
        if (!travelled) this.velocity = { x: 0, y: 0 };
      }
      const walking = travelled > 1e-6;
      this.gait.advance(
        state.position.x - previous.x,
        state.position.y - previous.y,
        travelled / scale,
        depth,
        dt,
        !!stair,
        reduced,
      );
      this.drawExplorer();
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
        this.arrivedAt(this.targetNode)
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
      this.animateSky(time, reduced, state);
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
      active.gait.face(dx, dy);
      active.drawExplorer();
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
      if (first) {
        state.discoveries.push(n.action.discovery);
        playAwakening = DISCOVERIES.every((d) =>
          state.discoveries.includes(d.id),
        );
      }
      save();
      active.discoveryFeedback(n, first);
      const discovery = getDiscovery(n.action.discovery);
      if (discovery)
        callbacks.onNotice(
          first
            ? discovery.text +
                (playAwakening ? ' 回声已齐，回庭院唤醒机甲吧。' : '')
            : discovery.again,
        );
      return;
    }
    callbacks.onAction(n.action);
  }
  function enter(id: string, spawnId = 'default') {
    if (destroyed || transitioning || !SCENES.some((s) => s.id === id)) return;
    const def = getScene(id),
      spawn =
        def.spawnPoints[playAwakening && id === 'hub' ? 'default' : spawnId];
    if (!spawn) return;
    transitioning = true;
    veil = skyTint(id);
    prefetchScene(def);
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
      const leaving = active;
      leaving.cameras.main.fadeOut(
        250,
        ...veil,
        (_camera: Phaser.Cameras.Scene2D.Camera, progress: number) => {
          leaving.approach = 1 + 0.045 * progress ** 2;
          leaving.configureCamera();
        },
      );
      transitionTimer = setTimeout(finish, 260);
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
    replayAwakening() {
      if (
        transitioning ||
        state.sceneId !== 'hub' ||
        !DISCOVERIES.every((d) => state.discoveries.includes(d.id))
      )
        return;
      playAwakening = true;
      enter('hub');
    },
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
      else callbacks.onNotice('请先回到庭院，再选择入口。');
    },
  };
}
