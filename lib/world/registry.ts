import type { SceneDefinition, WorldAction, InteractionNode } from './types';
import hub from './courtyard/hub.json' with { type: 'json' };
import life from './courtyard/life.json' with { type: 'json' };
import undergraduate from './courtyard/undergraduate.json' with { type: 'json' };
import graduate from './courtyard/graduate.json' with { type: 'json' };
import vault from './courtyard/vault.json' with { type: 'json' };

type ChapterInfo = Pick<
  SceneDefinition,
  'id' | 'title' | 'en' | 'description' | 'returnTo'
> & {
  nodes: Omit<InteractionNode, 'x' | 'y'>[];
};
const chapters: ChapterInfo[] = [
  {
    id: 'hub',
    title: '云上庭院',
    en: 'CLOUD COURT',
    description: '守望机甲沉睡在云端。沿石阶走向星仪、书库和工坊。',
    nodes: [
      {
        id: 'cockpit-door',
        label: '航迹室',
        hint: '工牌、教育经历与荣誉。',
        category: 'profile',
        action: { type: 'enter-scene', sceneId: 'life' },
      },
      {
        id: 'archive-door',
        label: '旧纸库',
        hint: '走进机甲下方的拱门，翻阅文章与笔记。',
        category: 'blog',
        action: { type: 'enter-scene', sceneId: 'undergraduate' },
      },
      {
        id: 'workshop-door',
        label: '试作间',
        hint: '项目工作台、工程笔记与角落里的小街机。',
        category: 'projects',
        action: { type: 'enter-scene', sceneId: 'graduate' },
      },
      {
        id: 'hull-record',
        label: '灯座上的铭牌',
        hint: '灯座嵌着一小块旧装甲。',
        hidden: true,
        action: {
          type: 'inspect',
          text: '「拆开，是为了理解它如何运转。」这台机甲的故事还会继续。',
        },
      },
    ],
  },
  {
    id: 'life',
    title: '航迹室',
    en: 'THE WAYFINDER',
    description: '驾驶员的档案，与沿途留下的生活记录。',
    returnTo: { sceneId: 'hub', spawnId: 'cockpit' },
    nodes: [
      {
        id: 'life-exit',
        label: '回到云上庭院',
        hint: '回到庭院中的入口。',
        category: 'exit',
        action: { type: 'enter-scene', sceneId: 'hub', spawnId: 'cockpit' },
      },
      {
        id: 'profile-badge',
        label: '驾驶员档案',
        hint: '简介、教育、经历与荣誉，收在同一份档案里。',
        category: 'profile',
        action: { type: 'open-content', contentId: 'profile' },
      },
      {
        id: 'cockpit-log',
        label: '航行日志',
        hint: '代码之外的生活记录。',
        category: 'blog',
        action: { type: 'open-collection', chapter: 'life' },
      },
      {
        id: 'sleeping-signal',
        label: '旧电台',
        hint: '旋钮旁还亮着一粒小灯。',
        hidden: true,
        action: { type: 'discover', discovery: 'sleepy-eye' },
      },
    ],
  },
  {
    id: 'undergraduate',
    title: '旧纸库',
    en: 'THE PAPER ARCHIVE',
    description: '翻一页旧笔记，也看看当时的比赛与思路。',
    returnTo: { sceneId: 'hub', spawnId: 'archive' },
    nodes: [
      {
        id: 'undergraduate-exit',
        label: '回到云上庭院',
        hint: '回到庭院中的入口。',
        category: 'exit',
        action: { type: 'enter-scene', sceneId: 'hub', spawnId: 'archive' },
      },
      {
        id: 'all-articles',
        label: '阅览桌',
        hint: '所有文章与笔记，按栏目整理。',
        category: 'blog',
        action: { type: 'open-collection' },
      },
      {
        id: 'competition-log',
        label: '比赛记录册',
        hint: 'ICPC 2022 合肥赛区 · SZTU_AtDawn 队总结。',
        category: 'blog',
        action: { type: 'open-content', contentId: 'cnblogs-16913984' },
      },
      {
        id: 'private-door',
        label: '书柜后的一扇窄门',
        hint: '锁孔里透出一点暖光。',
        hidden: true,
        action: { type: 'open-vault' },
      },
      {
        id: 'folded-page',
        label: '书页上的纸鹤',
        hint: '有人把这一页折了起来。',
        hidden: true,
        action: { type: 'discover', discovery: 'paper-crane' },
      },
    ],
  },
  {
    id: 'graduate',
    title: '试作间',
    en: 'THE PROTOTYPE ROOM',
    description: '试一件作品，留一份工程笔记，也在街机角落玩一局。',
    returnTo: { sceneId: 'hub', spawnId: 'workshop' },
    nodes: [
      {
        id: 'graduate-exit',
        label: '回到云上庭院',
        hint: '回到庭院中的入口。',
        category: 'exit',
        action: { type: 'enter-scene', sceneId: 'hub', spawnId: 'workshop' },
      },
      {
        id: 'project-console',
        label: '项目工作台',
        hint: '打开 GitHub 作品与在线演示。',
        category: 'projects',
        action: { type: 'open-projects' },
      },
      {
        id: 'circuit-console',
        label: '备用电路',
        hint: '转动接头，让电流走到出口。',
        category: 'play',
        action: { type: 'open-game', game: 'circuit' },
      },
      {
        id: 'workshop-notes',
        label: '工程笔记',
        hint: '研习、验证与协作的记录。',
        category: 'blog',
        action: { type: 'open-collection', chapter: 'graduate' },
      },
      {
        id: 'arcade-terminal',
        label: '街机角 · 游戏室',
        hint: '选一个游戏玩一局，返回后仍在这台街机旁。',
        category: 'play',
        action: { type: 'open-arcade' },
      },
      {
        id: 'tiny-repairer',
        label: '桌角的小机甲',
        hint: '它似乎正在值班。',
        hidden: true,
        action: { type: 'discover', discovery: 'pocket-mecha' },
      },
    ],
  },
  {
    id: 'vault',
    title: '私藏室',
    en: 'A ROOM OF ONE’S OWN',
    description: '有些页，只留给自己。',
    returnTo: { sceneId: 'undergraduate', spawnId: 'private-door' },
    nodes: [
      {
        id: 'vault-exit',
        label: '回到旧纸库',
        hint: '回到书柜前的通道。',
        category: 'exit',
        action: {
          type: 'enter-scene',
          sceneId: 'undergraduate',
          spawnId: 'private-door',
        },
      },
      {
        id: 'vault-notebook',
        label: '旧笔记',
        hint: '翻开只属于自己的记录。',
        action: { type: 'open-vault' },
      },
      {
        id: 'vault-archive',
        label: '私人档案柜',
        hint: '把过去写下的话收好。',
        action: { type: 'open-vault' },
      },
      {
        id: 'vault-inscription',
        label: '柜门上的小字',
        hint: '一行不太显眼的字。',
        hidden: true,
        action: {
          type: 'inspect',
          text: '「这里不需要交出一个更好的自己。先坐一会儿。」',
        },
      },
    ],
  },
];
const models: Record<
  string,
  {
    walkable: number[][][];
    obstacles: number[][][];
    stairs: SceneDefinition['stairs'];
    spawnPoints: Record<string, number[]>;
    points: Record<string, number[][]>;
    effects: (string | number)[][];
  }
> = { hub, life, undergraduate, graduate, vault };
const point = ([x, y]: number[]) => ({ x, y });
export const SCENES: SceneDefinition[] = chapters.map((info) => {
  const model = models[info.id];

  const { walkable, obstacles, stairs, spawnPoints, points, effects } = model;
  return {
    ...info,
    art: '/art/courtyard/' + info.id + '.webp',
    width: 1600,
    height: 900,
    playerScale: info.id === 'hub' ? 0.47 : 0.64,
    layoutVersion: 30,
    overview: { x: 50, y: 50 },
    walkable,
    obstacles,
    stairs,
    effects: effects.map(([kind, x, y, width, direction = 1]) => {
      if (
        (kind !== 'eye' &&
          kind !== 'fall' &&
          kind !== 'steam' &&
          kind !== 'orrery' &&
          kind !== 'moon') ||
        typeof x !== 'number' ||
        typeof y !== 'number' ||
        typeof width !== 'number' ||
        typeof direction !== 'number'
      )
        throw Error('Invalid scene effect: ' + info.id);
      return { kind, x, y, width, direction };
    }),
    spawnPoints: Object.fromEntries(
      Object.entries(spawnPoints).map(([id, p]) => [id, point(p)]),
    ),
    nodes: info.nodes.map((n) => ({
      ...n,
      ...point(points[n.id][0]),
      effectPoint: point(points[n.id][1]),
      radius: info.id === 'hub' ? 33 : 44,
    })),
  };
});
export const getScene = (id: string) =>
  SCENES.find((s) => s.id === id) ?? SCENES[0];
export const CHAPTERS = [
  {
    id: 'undergraduate',
    title: '本科',
    subtitle: '2019–2023',
    scene: 'undergraduate',
  },
  { id: 'graduate', title: '研究生', subtitle: '2025 至今', scene: 'graduate' },
  { id: 'life', title: '杂谈', subtitle: '沿途拾录', scene: 'life' },
] as const;
type District = {
  id: string;
  title: string;
  subtitle: string;
  nodeId: string;
  action: WorldAction;
  sceneId: string;
  position: { x: number; y: number };
};
export const DISTRICTS: District[] = (
  [
    {
      id: 'profile',
      title: '航迹室',
      subtitle: '简介、教育、经历与荣誉',
      nodeId: 'cockpit-door',
      sceneId: 'life',
      action: { type: 'open-content', contentId: 'profile' },
    },
    {
      id: 'blog',
      title: '旧纸库',
      subtitle: '全部文章与笔记',
      nodeId: 'archive-door',
      sceneId: 'undergraduate',
      action: { type: 'open-collection' },
    },
    {
      id: 'projects',
      title: '试作间',
      subtitle: 'GitHub 作品与在线演示',
      nodeId: 'workshop-door',
      sceneId: 'graduate',
      action: { type: 'open-projects' },
    },
  ] satisfies Omit<District, 'position'>[]
).map((d) => {
  const p = getScene('hub').nodes.find((n) => n.id === d.nodeId)!.effectPoint!;
  return { ...d, position: { x: p.x / 16, y: p.y / 9 } };
});
