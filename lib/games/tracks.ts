import type { CircuitSize } from './circuit-repair.ts';
import type { SweeperLevelId } from './mech-sweeper.ts';
import type { FaultLevelId } from './fault-finder.ts';
import type { FlowSize } from './flow.ts';
import type { HashiSize } from './hashi.ts';
import type { Algorithm, MazeSize } from './maze.ts';
import { isPlainObject } from './kit.ts';

function track<T>(title: string, names: string, levels: T[], seeds: number[]) {
  return {
    title,
    stops: names
      .split(' ')
      .map((name, i) => ({ name, seed: seeds[i], option: levels[i] })),
  };
}
const grades = ['cadet', 'tech', 'chief'] as const;
const span = <T>(values: readonly T[], n: number) =>
  values.flatMap((v) => Array<T>(n).fill(v));

/** Curated fixed seeds deliberately outside the daily calendar. Keep order
 * for the route, persist by seed so a new stop cannot displace a record. */
export const TRACKS = {
  'circuit-repair': track<CircuitSize>(
    '主板复电',
    '电源 枢纽 短支路 交点 回型线 双弯道 错列 母线 星形架 盲区 分流环 全舰点亮',
    span([4, 5, 6, 7] as const, 3),
    [
      22107, 22108, 22110, 22223, 22220, 22221, 22314, 22325, 22323, 22421,
      22425, 22417,
    ],
  ),
  'mech-sweeper': track<SweeperLevelId>(
    '月面勘探',
    '落点 缓坡 浅坑 山脊 玄武岩 断崖 暗海 熔岩管 冰缘 极夜 背面 深空站',
    span(grades, 4),
    [8529, 8514, 8492, 8504, 8526, 8521, 8497, 8485, 8612, 8801, 8755, 8599],
  ),
  'fault-finder': track<FaultLevelId>(
    '检修班次',
    '空载 零刻度 接头 对照表 旁通阀 双讯号 重叠区 转接板 漏报 隐线 交错线 试运行',
    span(grades, 4),
    [
      23724, 23732, 23728, 23723, 23824, 23834, 23842, 23837, 23936, 23929,
      23943, 23944,
    ],
  ),
  flow: track<FlowSize>(
    '城市灯带',
    '河岸 栈桥 折返 商店街 电车 立交环 地铁口 新城区 车站 天际线 旧巷 万家灯火',
    [5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 9, 9],
    [
      22612, 22615, 22724, 22730, 22729, 22817, 22827, 22826, 22915, 22923,
      23024, 23018,
    ],
  ),
  hashi: track<HashiSize>(
    '群岛航线',
    '灯塔岛 近岸 小双岛 白沙湾 风帆屿 双礁 远港 沉船湾 星罗湾 长桥群 落日礁 尽头岛',
    span(['small', 'medium', 'large'] as const, 4),
    [
      22827, 22814, 22825, 22833, 22919, 22929, 22918, 22922, 23027, 23017,
      23026, 23022,
    ],
  ),
  maze: track<{ size: MazeSize; alg: Algorithm }>(
    '逐风赛道',
    '码头 水渠 温室 回廊 悬梯 钟楼 观景台 大剧场 神殿 天空城 镜墙群 通天塔',
    (
      [
        'prim',
        'kruskal',
        'backtracker',
        'wilson',
        'prim',
        'kruskal',
        'wilson',
        'backtracker',
        'prim',
        'wilson',
        'kruskal',
        'backtracker',
      ] as const
    ).map((alg, i) => ({
      alg,
      size: i < 4 ? 'small' : i < 8 ? 'medium' : 'large',
    })),
    [
      25036, 25238, 24935, 25137, 25440, 25642, 25541, 25339, 25844, 25945,
      26046, 25743,
    ],
  ),
};
export type TrackId = keyof typeof TRACKS;
export type TrackRecords = Record<string, number>;
export function readTrackRecords(value: unknown): TrackRecords | null {
  if (!isPlainObject(value)) return null;
  const records: TrackRecords = {};
  for (const [seed, t] of Object.entries(value)) {
    if (
      /^\d{1,10}$/.test(seed) &&
      typeof t === 'number' &&
      Number.isFinite(t) &&
      t >= 0 &&
      t <= 8640000
    )
      records[seed] = t;
  }
  return records;
}
export function recordStop(
  prev: TrackRecords,
  seed: number,
  time: number,
): TrackRecords {
  if (!Number.isFinite(time) || time < 0) return prev;
  return {
    ...prev,
    [seed]: Math.min(prev[seed] ?? Infinity, Math.max(1, Math.round(time))),
  };
}
