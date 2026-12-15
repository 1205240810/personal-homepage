import { PULSE_LEVELS } from '../pulse-puzzle.ts';

export type GameId =
  | 'holdem-lab'
  | 'blackjack'
  | 'signal-pulse'
  | 'sudoku'
  | 'yahtzee'
  | 'stud'
  | 'circuit-repair'
  | 'mech-sweeper'
  | 'fault-finder'
  | 'life'
  | 'langton'
  | 'sand'
  | 'laser'
  | 'flow'
  | 'hashi'
  | 'maze'
  | 'rulewords'
  | 'timeloop'
  | 'chess'
  | 'go'
  | 'gomoku'
  | 'hanami'
  | 'quoridor'
  | 'junqi'
  | 'expedition'
  | 'bazaar'
  | 'glaze'
  | 'brocade';

export type GameDefinition = {
  id: GameId;
  title: string;
  description: string;
  href: string;
  category: string;
  controls: string;
  estimatedDuration: string;
  /** Set for games with a date-seeded puzzle; shown in the game room's「今日挑战」. */
  daily?: string;
  /** Online room mode, listed in the game room's「联机对战」section. */
  online?: { href: string; title: string; format: string; pitch: string };
};

// Stable game IDs and routes keep homepage and world entrances independent
// from each game's implementation. Add a working route before listing a game.
export const GAMES: readonly GameDefinition[] = [
  {
    id: 'holdem-lab',
    title: '德州扑克练习桌',
    description:
      '坐进完整牌桌，自定 2–9 人、盲注与筹码；挑战不同 AI 性格，再拆开每个选择的思路。',
    href: '/games/holdem-lab',
    category: '策略练习',
    controls: '鼠标或触控选择行动',
    estimatedDuration: '每手约 1–3 分钟',
    online: {
      href: '/games/holdem-lab/online',
      title: '德州联机',
      format: '2 人 + AI',
      pitch:
        '和朋友同桌，与 1–3 位 AI 对弈，各自争夺底池；底牌只有自己看得到。',
    },
  },
  {
    id: 'blackjack',
    title: '暗牌 21',
    description:
      '自定虚拟筹码，练习要牌、加倍与分牌。跟着新手教程上桌，再让教练解释每次选择。',
    href: '/games/blackjack',
    category: '牌桌推演',
    controls: '鼠标或触控；支持要牌、停牌、加倍、分牌与投降',
    estimatedDuration: '每局约 1 分钟',
    online: {
      href: '/games/blackjack/online',
      title: '21 点单挑',
      format: '1 对 1',
      pitch: '轮流坐庄，服务器洗牌发牌，暗牌只给自己看。',
    },
  },
  {
    id: 'sudoku',
    title: '九间数独',
    description:
      '120 道唯一解题目，逐格找回秩序。保留自己的笔记，或让教练解释下一步推理。',
    href: '/games/sudoku',
    category: '逻辑推理',
    controls: '点击格子与数字；方向键移动，1–9 填数，N 切换笔记',
    estimatedDuration: '每题约 5–20 分钟',
  },
  {
    id: 'yahtzee',
    title: '快艇骰子',
    description:
      '五颗骰子，十三个分栏。决定保留哪些点数，与蓝调 AI 比一场取舍。',
    href: '/games/yahtzee',
    category: '骰子策略',
    controls: '点击骰子保留，选择分栏后确认计分',
    estimatedDuration: '每场约 8–15 分钟',
  },
  {
    id: 'stud',
    title: '绯夜五张梭哈',
    description:
      '一暗四明，读牌也读下注。与夜莺 AI 练习十手，再从赛后建议里拆解自己的选择。',
    href: '/games/stud',
    category: '牌桌推演',
    controls: '鼠标或触控选择下注；C 过牌或跟注，F 弃牌',
    estimatedDuration: '每手约 1–2 分钟',
  },
  {
    id: 'signal-pulse',
    daily: '今日灯阵：4×4 至 6×6，按最短步数挑战三星',
    title: '信号接力',
    description: `${PULSE_LEVELS.length} 道渐进灯阵与每日 4×4 至 6×6 挑战。利用相邻灯的连锁变化，让整个灯阵归零，随时保存继续。`,
    href: '/games/signal-pulse',
    category: '灯阵逻辑',
    controls: '点击或轻触灯格，翻转自己与相邻灯',
    estimatedDuration: '适合短暂休息',
  },
  {
    id: 'circuit-repair',
    title: '线路检修',
    description:
      '机甲核心断了电。旋转每一块线路，让电流接通所有端点灯，且不留一个断头。每天一张今日线路。',
    href: '/games/circuit-repair',
    category: '旋转解谜',
    controls:
      '点击顺时针旋转，右键或 Shift + 点击逆时针；方向键移动，L 锁定线路块',
    estimatedDuration: '每张约 1–6 分钟',
    daily: '今日线路：同一天、同尺寸，所有人拿到同一张',
  },
  {
    id: 'mech-sweeper',
    title: '机甲扫雷',
    description:
      '检修舱里藏着故障模块。读懂信号数字，插旗标出每一处故障；误触一下，就是短路。第一次扫描一定安全。',
    href: '/games/mech-sweeper',
    category: '推理排查',
    controls:
      '点击扫描，右键、长按或标记模式插旗，点满旗的数字一次扫开周围；方向键移动，F 插旗',
    estimatedDuration: '每张约 1–8 分钟',
    daily: '今日故障舱：每天一张，第一次扫描一定安全',
  },
  {
    id: 'fault-finder',
    title: '故障排查',
    description:
      '传感器只告诉你每条线路上有几个故障。交叉比对读数，推断出到底是哪几个模块坏了——答案唯一，不用猜。',
    href: '/games/fault-finder',
    category: '逻辑推理',
    controls:
      '点击模块在故障、正常、未判断之间切换；方向键移动，F 标故障，X 标正常',
    estimatedDuration: '每张约 1–6 分钟',
    daily: '今日排查：传感器读数推理，答案唯一',
  },
  {
    id: 'life',
    title: '生命游戏沙盒',
    description:
      '画下细胞，观察它们繁衍。20 种图案、12 道构造挑战，试着造一艘会平移的飞船，或让整片星光在第 130 代熄灭。',
    href: '/games/life',
    category: '沙盒模拟',
    controls:
      '点击拖动画细胞，滚轮或双指缩放；空格播放，N 单步，方向键加回车逐格编辑',
    estimatedDuration: '随玩随停，每道挑战约 2–10 分钟',
    daily: '今日引线：限定格数，让图案撑过指定代数',
  },
  {
    id: 'langton',
    title: '朗顿蚂蚁',
    description:
      '一只只会左转右转的蚂蚁，一万步混沌之后突然修起高速路。可放多只蚂蚁、自定义 RLLR 之类的转向规则，最快每帧十万步。',
    href: '/games/langton',
    category: '沙盒模拟',
    controls: '点击放蚂蚁，滚轮缩放；空格运行，N 单步，[ ] 调速',
    estimatedDuration: '随看随停',
  },
  {
    id: 'sand',
    title: '落沙模拟',
    description:
      '撒一把沙、倒一桶水、点一把火：沙会堆坡、水会摊平、油浮在水上、火烧光植物后化成烟。笔刷大小可调，场景能存到本机。',
    href: '/games/sand',
    category: '沙盒模拟',
    controls: '按住拖动撒元素；1–7 选元素，[ ] 调笔刷，空格暂停',
    estimatedDuration: '随玩随停',
  },
  {
    id: 'laser',
    title: '光线反射',
    description:
      '摆镜子、放分光镜，让一束激光点亮所有目标。18 道手工关卡，加上保证有解的随机关卡和今日光路，按用块数评星。',
    href: '/games/laser',
    category: '逻辑解谜',
    controls: '点格子放镜子、再点旋转，右键移除；方向键移动，回车放置',
    estimatedDuration: '每关约 1–5 分钟',
    daily: '今日光路：8×8 随机关卡，保证有解',
  },
  {
    id: 'flow',
    title: '连线解谜',
    description:
      '把同色圆点两两连起来，而且要把整张棋盘铺满。5×5 到 9×9 随机出题，保证有铺满的解；每天一道今日连线，记录各尺寸最快用时。',
    href: '/games/flow',
    category: '逻辑解谜',
    controls: '从圆点按住拖到同色圆点；方向键移动，回车开始/结束画线',
    estimatedDuration: '每题约 1–5 分钟',
    daily: '今日连线：7×7，保证能铺满',
  },
  {
    id: 'hashi',
    title: '数桥',
    description:
      '在岛与岛之间架桥：岛上的数字就是它的桥数，桥只走横竖、不能交叉、两岛之间最多两座，最后所有岛连成一片。每题都由求解器确认唯一解。',
    href: '/games/hashi',
    category: '逻辑解谜',
    controls: '先后点两座岛架桥，或从岛上滑动；方向键在该方向加桥',
    estimatedDuration: '每题约 2–8 分钟',
    daily: '今日数桥：9×9，唯一解',
  },
  {
    id: 'maze',
    title: '迷宫竞速',
    description:
      '四种算法现场生成迷宫（可以看着它一格格长出来），然后从左上角冲到右下角。Shift 一路跑到岔路口，手机上滑动即可；每天一张今日迷宫，记录最快用时。',
    href: '/games/maze',
    category: '反应竞速',
    controls: '方向键或 WASD 移动，Shift 快跑到岔路；手机滑动',
    estimatedDuration: '每局约 20 秒–3 分钟',
    daily: '今日迷宫：16×16，算法每天轮换',
  },
  {
    id: 'rulewords',
    title: '改写规则',
    description:
      '规则就写在地上：推动字块拼出「机甲 是 你」「旗 是 赢」「水 是 沉」……拆掉一条规则，墙就不再挡路。24 个由浅入深的原创关卡，支持撤销与重来。',
    href: '/games/rulewords',
    category: '逻辑解谜',
    controls: '方向键/WASD 移动推字，Z 撤销，R 重来；手机滑动',
    estimatedDuration: '每关约 1–10 分钟',
  },
  {
    id: 'timeloop',
    title: '时间回溯',
    description:
      '每一轮的操作都会被录下来。回溯之后，过去的你们按录像重演：一个踩住压力板，一个去开下一扇门，现在的你从中间穿过去。20 个手工关卡，支持撤销与重来。',
    href: '/games/timeloop',
    category: '逻辑解谜',
    controls: '方向键/WASD 移动，空格等待，T 回溯，Z 撤销；手机滑动',
    estimatedDuration: '每关约 1–8 分钟',
  },
  {
    id: 'chess',
    title: '国际象棋',
    description:
      '十档 AI 对弈，支持王车易位、吃过路兵、升变与和棋判定。40 道杀局和战术题附中文解析，走错后可查看对手的反击；另有 2 个基本残局练习。',
    href: '/games/chess',
    category: '棋类对弈',
    controls: '点子再点目标格；键盘方向键移动焦点、回车落子',
    estimatedDuration: '一局约 10–40 分钟',
  },
  {
    id: 'go',
    title: '围棋',
    description:
      '9 / 13 / 19 路与十档 AI，支持让子、提子、劫和数子，9 路更适合练习。38 道死活与吃子题附中文解析，包含打劫与双活；走错后可查看对手的反击。',
    href: '/games/go',
    category: '棋类对弈',
    controls: '点交叉点落子；键盘方向键移动、回车落子',
    estimatedDuration: '9 路一局约 10–20 分钟',
    online: {
      href: '/games/go/online',
      title: '围棋联机',
      format: '1 对 1',
      pitch: '9 / 13 / 19 路，悔棋请求，双方确认点目。',
    },
  },
  {
    id: 'gomoku',
    title: '五子棋',
    description:
      '15 路五子棋，十档 AI、双人同屏和好友联机，可选黑棋禁手。另有 24 道连五、防守和双重威胁练习。',
    href: '/games/gomoku',
    category: '棋类对弈',
    controls: '点交叉点落子',
    estimatedDuration: '一局约 5–15 分钟',
    online: {
      href: '/games/gomoku/online',
      title: '五子棋联机',
      format: '1 对 1',
      pitch: '可选禁手，悔棋需对方同意，再来一局交换黑白。',
    },
  },
  {
    id: 'hanami',
    title: '花街七席',
    description:
      '两人卡牌对局：给茶楼七位宾客送礼，四种行动（藏、舍、赠、比）每轮各用一次，你送我抢，争夺宾客青睐。五档 AI，高档会结合多种可能的牌局推演。',
    href: '/games/hanami',
    category: '卡牌策略',
    controls: '先点行动，再点手牌，确认出牌',
    estimatedDuration: '一局约 10–20 分钟',
    online: {
      href: '/games/hanami/online',
      title: '花街七席联机',
      format: '1 对 1',
      pitch: '服务器发牌，对手的手牌、藏牌和弃牌永远看不到。',
    },
  },
  {
    id: 'quoridor',
    title: '步步为营',
    description:
      '9×9 棋盘、每人 10 块墙：每回合走一步或放一块墙，先抵达对岸者胜。墙不能把路完全堵死，面对面还能跳。六档 AI 或双人同屏，也能联机。',
    href: '/games/quoridor',
    category: '棋类对弈',
    controls: '点亮点走棋；切到横墙 / 竖墙后点交叉点放墙',
    estimatedDuration: '一局约 5–15 分钟',
    online: {
      href: '/games/quoridor/online',
      title: '步步为营联机',
      format: '1 对 1',
      pitch: '服务器校验每一步与每块墙，再局交换先后手。',
    },
  },
  {
    id: 'junqi',
    title: '军棋',
    description:
      '两人陆战棋：先布阵，再沿公路与铁路调兵，工兵能在铁路上拐弯，行营里不能被攻击。暗棋由裁判只报胜负，夺下军旗或让对方无子可动即胜。五档 AI，也能联机。',
    href: '/games/junqi',
    category: '棋类对弈',
    controls:
      '布阵时点两子互换或拖动；对局中点己方棋子，再点绿点走棋、红框进攻',
    estimatedDuration: '一局约 15–30 分钟',
    online: {
      href: '/games/junqi/online',
      title: '军棋联机',
      format: '1 对 1',
      pitch: '各自布阵，服务器保管真实阵型当裁判，只公布交战胜负。',
    },
  },
  {
    id: 'expedition',
    title: '丝路远行',
    description:
      '两人卡牌对局：五条商路从长安到波斯，驿站牌只能越走越远；开路先付 20 盘缠，投契让盈亏翻倍。五档 AI，高档会推演多种牌局。',
    href: '/games/expedition',
    category: '卡牌策略',
    controls: '点手牌，出到商路或弃到驿站，再摸一张',
    estimatedDuration: '一局约 15–30 分钟',
    online: {
      href: '/games/expedition/online',
      title: '丝路远行联机',
      format: '1 对 1',
      pitch: '服务器发牌，对手手牌与牌堆顺序永远看不到。',
    },
  },
  {
    id: 'bazaar',
    title: '刺桐市集',
    description:
      '两人交易卡牌：在泉州港的市集上进货、换货、出货，货卖得越早越值钱，成批出货另有赏银，驼队最大者再得 5 两。三局两胜，五档 AI。',
    href: '/games/bazaar',
    category: '卡牌策略',
    controls: '选市集或手里的货，再点拿、牵骆驼、换货或卖货',
    estimatedDuration: '一场约 15–25 分钟',
    online: {
      href: '/games/bazaar/online',
      title: '刺桐市集联机',
      format: '1 对 1',
      pitch: '服务器发牌，对手的货与赏银面值永远看不到。',
    },
  },
  {
    id: 'glaze',
    title: '琉璃坊',
    description:
      '两人釉砖拼贴：从窑口挑走同色釉砖、摆上料架，一层摆满就贴上照壁；连成片越多分越高，拿多了摔成碎瓷扣分。五档 AI，也能联机。',
    href: '/games/glaze',
    category: '桌面策略',
    controls: '点窑口里的釉砖，再点自己的料架',
    estimatedDuration: '一局约 15–25 分钟',
    online: {
      href: '/games/glaze/online',
      title: '琉璃坊联机',
      format: '1 对 1',
      pitch: '服务器校验每一步并从袋中补砖，再局交换先手。',
    },
  },
  {
    id: 'brocade',
    title: '锦绣织造',
    description:
      '两人织坊经营：收五色丝线、购入织品换来永久折扣，越买越便宜，攒够织品还能迎来贵客。有人达到 15 点后打完本轮，声望高者胜。五档 AI，也能联机。',
    href: '/games/brocade',
    category: '桌面策略',
    controls: '点丝线拿取，点织品购入或预订',
    estimatedDuration: '一局约 20–30 分钟',
    online: {
      href: '/games/brocade/online',
      title: '锦绣织造联机',
      format: '1 对 1',
      pitch: '服务器洗牌补牌，暗订的织品对手看不到，再局交换先手。',
    },
  },
] as const;

export function getGame(id: GameId): GameDefinition {
  return GAMES.find((game) => game.id === id)!;
}
