import { contentSource } from '@/lib/content/source';
import { GAMES } from '@/lib/games/catalog';
import {
  WORKBENCH_PROJECTS,
  PROJECT_PRESENTATION,
} from '@/lib/workbench-projects';
import { experiments } from '@/lib/studio/experiments';
import { films } from '@/lib/studio/films';
import { tools } from '@/lib/studio/tools';
import type { SearchItem } from '@/lib/site-search';

// Only public routes and selected descriptive fields. In particular, the
// local preview may expose drafts to its owner, never to this index.
export async function GET() {
  const articles = (await contentSource.list()).filter(
    (post) => post.status === 'published',
  );
  const items: SearchItem[] = [
    {
      kind: '页面',
      title: '机甲制造局',
      href: '/forge',
      detail: '组装机甲与导出设计图',
      keywords: '工作台 零件 3D',
    },
    {
      kind: '页面',
      title: '算法实验室',
      href: '/lab',
      detail: '交互演示',
      keywords: '工作台',
    },
    {
      kind: '页面',
      title: '影像',
      href: '/videos',
      detail: '短片与 MV',
      keywords: '视频 电影 放映',
    },
    {
      kind: '页面',
      title: '键盘乐队',
      href: '/band',
      detail: '敲四个音，让鸭子接唱',
      keywords: 'Keyboard Jam BAND 演奏 旋律 音乐',
    },
    {
      kind: '页面',
      title: '游戏室',
      href: '/games',
      detail: '单机与好友联机',
      keywords: '游戏 对战',
    },
    {
      kind: '页面',
      title: '工具箱',
      href: '/tools',
      detail: '在本机处理',
      keywords: '工作台',
    },
    {
      kind: '页面',
      title: '人生航迹',
      href: '/journey',
      detail: '学习与竞赛经历',
      keywords: '关于我 合肥 复盘',
    },
    { kind: '页面', title: '首页', href: '/', keywords: '徒手拆机甲 TSCJJ' },
    {
      kind: '页面',
      title: '作品与源码',
      href: '/projects',
      keywords: 'GitHub 项目',
    },
    {
      kind: '页面',
      title: '文章与笔记',
      href: '/archive',
      keywords: '目录 博客',
    },
    { kind: '页面', title: '工作台', href: '/workbench', keywords: '项目演示' },
    {
      kind: '页面',
      title: '关于我',
      href: '/about',
      keywords: '经历 个人资料',
    },
    {
      kind: '页面',
      title: '游戏幕后',
      href: '/games/behind',
      keywords: '迷宫 五子棋 数独 回看 复盘',
    },
    {
      kind: '页面',
      title: '云上庭院',
      href: '/explore',
      keywords: '进入机甲 探索机甲世界 回声',
    },
    {
      kind: '页面',
      title: '今日挑战',
      href: '/games?mode=daily',
      keywords: '游戏 每日挑战',
    },
    {
      kind: '页面',
      title: '联机对战',
      href: '/games?mode=online',
      keywords: '游戏 好友对战',
    },
    {
      kind: '游戏',
      title: '晴空尸潮',
      href: 'https://tscjj.com/sunny/',
      detail: '1–4 人合作',
      keywords: 'Sunny Side Z suuny 联机',
    },
  ];
  for (const movie of films)
    items.push({
      kind: '影像',
      title: movie.title,
      detail: movie.category,
      href: '/videos?film=' + movie.id,
      keywords: [
        '视频',
        movie.id,
        movie.credits,
        movie.aliases,
        ...movie.chapters.map((chapter) => chapter.title),
      ].join(' '),
    });
  for (const demo of WORKBENCH_PROJECTS)
    items.push({
      kind: '作品',
      title: demo.title,
      detail: demo.category,
      href: '/workbench?project=' + demo.id + '#lab',
      keywords: PROJECT_PRESENTATION[demo.kind].stack + ' ' + demo.prompt,
    });
  for (const tool of tools)
    items.push({
      kind: '工具',
      title: tool.name,
      detail: tool.group,
      href: '/tools?tool=' + tool.id,
      keywords: tool.id + ' ' + tool.info,
    });
  for (const lab of experiments)
    items.push({
      kind: '实验',
      title: lab.name,
      detail: lab.title,
      href: '/lab?experiment=' + lab.id,
      keywords: '算法 ' + lab.topic,
    });
  const aliases: Record<string, string> = {
    'holdem-lab': '德州扑克 Texas Holdem 扑克',
    blackjack: '21点 二十一点 黑杰克',
    go: '围棋 围棋对战',
    chess: '西洋棋',
    gomoku: '五子棋',
    'mech-sweeper': '扫雷 minesweeper',
    quoridor: '墙棋',
  };
  for (const game of GAMES) {
    const keys = [game.id, game.category, aliases[game.id]].join(' ');
    items.push({
      kind: '游戏',
      title: game.title,
      detail: game.category,
      href: game.href,
      keywords: keys + ' ' + game.description + ' 单机',
    });
    if (game.online)
      items.push({
        kind: '联机',
        title: game.online.title,
        detail: game.online.format,
        href: game.online.href,
        keywords: keys + ' ' + game.title + ' 好友对战 双人',
      });
  }
  for (const post of articles)
    items.push({
      kind: '文章',
      title: post.title,
      href: '/posts/' + encodeURIComponent(post.slug),
      detail: post.date,
      keywords: [...post.tags, ...(post.categories ?? []), post.summary].join(
        ' ',
      ),
    });
  return Response.json(items, {
    headers: { 'Cache-Control': 'private, max-age=300' },
  });
}
