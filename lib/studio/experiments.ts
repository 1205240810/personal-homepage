export const experiments = [
  {
    id: 'pack',
    name: '背包问题',
    title: '给机甲装行囊',
    article: 'knapsack-dp',
    topic: '动态规划',
  },
  {
    id: 'path',
    name: '最短路',
    title: '画一条勘测路线',
    article: 'cnblogs-14100659',
    topic: 'Dijkstra 与 A*',
  },
  {
    id: 'bridges',
    name: '最小生成树',
    title: '给浮岛架桥',
    article: 'cnblogs-15018347',
    topic: 'Kruskal',
  },
  {
    id: 'nim',
    name: '博弈论',
    title: '拿走最后一颗',
    article: 'game-theory',
    topic: 'Nim 游戏',
  },
  {
    id: 'anneal',
    name: '模拟退火',
    title: '规划一趟巡回',
    article: '',
    topic: '旅行商问题',
  },
] as const;
export type LabId = (typeof experiments)[number]['id'];
export function findExperiment(experiment?: string) {
  return experiments.find((item) => item.id === experiment) ?? experiments[0];
}
