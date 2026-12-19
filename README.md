# 徒手拆机甲 · 个人工作台与云上庭院

「徒手拆机甲」的个人主页。可以从首页直接浏览文章、作品、档案和游戏，也可以跟着黄斗篷旅人走进云上庭院，寻找守望机甲遗失的三段回声。探索和游戏进度不影响公开内容的访问。

本公开仓库同时保存当前网站与早期「林间小院」的独立学习案例。公开历史已移除实名、未确认草稿与私藏档案数据；原始历史另作私有备份。项目整体尚未设置开源许可证。

- [正式网站](https://tscjj.com/)：腾讯云自托管，域名与 HTTPS 的配置见 [部署说明](docs/SELF-HOSTING.md#域名与-https)。
- [原 Sites 预览](https://tscjj-mecha-archive.c66745946.chatgpt.site/)：托管受众为仅所有者，与正式网站独立维护。
- [林间小院学习案例](examples/forest-courtyard/README.md)：独立运行旧版场景，阅读机制讲解并动手修改。
- [日常维护](docs/MAINTENANCE.md) · [游戏室与扩展](docs/GAMES.md) · [GitHub 维护与版本恢复](docs/GITHUB-MAINTENANCE.md) · [自有服务器部署](docs/SELF-HOSTING.md) · [来源记录](docs/SOURCES.md)

## 当前版本可以做什么

- **[首页与画集](docs/design/folio-art.md)** 以《山脊上的相遇》为主图。点图可放大细节、翻看机甲头部拆解图和五幅旧作。精选作品可直达相册分析、网络实验与游戏室。旧版封面见[设计记录](docs/design/forest-giant.md)和[改版前存档](https://github.com/1205240810/personal-homepage/tree/archive/pre-redesign-20261209)。
- **黑白主题**分别以暖橙落日和蓝色星体衬托机甲。黑色主题采用深蓝底色和冰蓝色控件，保留橙色点缀。按钮显示当前的「白色」或「黑色」，点击切换，刷新和跨页后保留选择。
- **[键盘乐队](https://tscjj.com/band)** 可在首页和独立的 `/band` 页面演奏。按 B、A、N、D 加入或静音四件乐器，空格让鸭子接唱，Esc 清空。分享链接用 `?riff=DABN` 传递音序，收到的人点一下才播放。
- **工作台**提供六个项目，可按网络工程、数据与算法、效率工具筛选。四个交互示例涵盖地址规划、相册筛选、配送路径与日均成本，另有两个源码流程导览。下方可阅读文章或进入游戏室与庭院。
- **[工作台新分区与影像](docs/STUDIO.md)** 包含五个可交互的算法实验、可拆解并导出设计图的机甲和十一件本地工具。「影像」收录[《world.execute(me);》](https://tscjj.com/videos?film=world-execute)、《世末歌者 · 回应版》和《徒手拆机甲》，可按镜头放映、沿声波定位并保存纪念票根。首页展示最新作品。关于页可以按年份回看经历，游戏室提供迷宫、五子棋、数独的复盘示例。
- **[云上庭院](docs/design/expedition.md)** 包括庭院、航迹室、旧纸库、试作间和需独立验证的私藏室。点地面行走，点标记自动走近互动，按 M 打开地图。手机可展开摇杆，键盘可用方向键或 WASD 移动，Shift 快走，空格、回车或 E 互动，Esc 停步或关闭面板。点「收集回声」查看线索，找齐后回庭院唤醒机甲。
- **音乐**由访客手动开启。探索页的原创配乐《云上回声》随场景变化，阅读时降低音量，进入后台暂停。首页另有 11 首配乐，可查看作者、原曲和许可链接，浏览器会保存曲目、进度与音量。
- **[游戏室](docs/GAMES.md)** 的 28 款游戏中，11 款支持好友联机，9 款提供今日挑战。可按分类筛选、搜索练习名，或在当前结果里随机开局。每款游戏都有带图解的上手题、规则与可选配乐。首页和游戏室另有入口通往独立部署的[《晴空尸潮》](https://tscjj.com/sunny/)。
- **联机对战**支持房间码和邀请链接。五子棋支持 15 路、可选黑棋禁手、协商悔棋与再局换色；围棋支持 9 / 13 / 19 路与让子、协商悔棋、双方确认点目和再局换色；21 点单挑轮流坐庄，支持要牌、停牌和加倍；德州支持两位真人与 1–3 位可选风格、难度的 AI 同桌。花街七席支持两人卡牌对局、私密手牌与双方确认下一轮。步步为营、丝路远行、刺桐市集、琉璃坊、锦绣织造和军棋也支持双人联机。断线后凭本机座位令牌恢复，服务器保管牌堆和未公开底牌，全部筹码为虚拟数值。
- **远洋牌室**提供 24 道七选五练习。整屏德州牌桌支持 2–9 人，自定小盲、大盲和每席初始筹码，入门、标准与进阶难度从下一手生效。九幅乘客肖像、手边筹码、发牌和下注反馈表现当前桌况。音乐、音效与行动语音可分别开关。每个选择都有 EV 对比、推荐尺度、具体理由、其他选择的取舍与下一步思考；普通尺度显示调整后的模型评分，估值敏感的巨大下注暂不评分，本机保存最近八手。整手结束后可切换全桌回放，查看各席底牌、按街行动线及 AI 实际执行的策略依据；全知回放不参与玩家的评分。复盘依据当时可见信息推断范围，比较有限抽样模型下的行动价值；不是严格 GTO 求解器，也不调用联网大模型。没有充值、提现或真钱交易。
- **暗牌 21**提供 24 道星图练习、Hi-Lo 记牌与休闲对局。标准规则练习支持自定义虚拟筹码、加倍、分牌、晚投降、保险和新手教程，庄家严格执行 S17。赛后教练按当时可见信息比较行动收益并标明近似边界。源码维护在 `standalone/blackjack`，见 [暗牌 21 说明](docs/BLACKJACK.md)。
- **逻辑与骰子练习**包括九间数独的 240 道唯一解和逐步推理教练、快艇骰子的 16 道留骰题及十三轮对弈。绯夜五张梭哈提供 16 道读牌练习、末张推演、双人封顶下注和赛后逐步决策建议。三款游戏都有原创程序音频和独立本机存档，维护方法见 [三款游戏接入说明](docs/GAMES-TRIO.md)。
- **信号接力**包括六阶段 30 关、12 幅 6×6 星图和三种每日灯阵。支持试按、提示、撤回与本机保存。星图与原有章节分别存档。
- **固定挑战**覆盖线路检修、机甲扫雷、故障排查、连线解谜、数桥与迷宫竞速，每款 12 道。光线反射有 18 道手工题，改写规则有 24 关，时间回溯有 20 关。棋类、策略桌游和模拟实验的完整清单见 [游戏室与扩展](docs/GAMES.md)。
- **线路检修**：旋转线路块，让机甲核心的电流接通所有端点灯且不留断头。题目由随机生成树保证有解，提供 4×4 到 7×7 四种尺寸、每天一张相同的「今日线路」，支持逆时针、锁定、撤回与逐步提示；各尺寸最佳用时与步数仅保存在当前浏览器。
- **机甲扫雷**：在检修舱里读信号数字、插旗标出故障模块，误触即短路。见习 / 技师 / 总工三档难度，每天一张「今日检修」，带虚线框的扫描起点必然连片展开，任何格子的第一次扫描都安全；见习附送一根保险丝吸收一次短路。支持右键、触控长按或标记模式插旗，点满旗的数字一次扫开周围；各难度最佳用时与通关次数仅保存在当前浏览器。
- **故障排查**：传感器只显示每条总线、支路和 2×2 节点上有几个故障，交叉比对读数，推断出到底是哪几个模块坏了。题目由生成器保证答案唯一、传感器面板极小（少一个就不唯一）；见习 / 技师 / 总工三档，每天一张今日排查，支持提示、键盘操作与本机记录。
- **可维护的文章档案**：74 篇公开旧文已迁入，保留日期、标签和来源链接。教育、经历和荣誉由独立数据文件管理；未确认草稿仅在维护者本地保存。
- **独立的私藏边界**：仓库保留访问控制代码，不包含私藏档案数据。Sites 版本需要本地密文、主人身份与独立密码配置；Node 部署关闭私藏接口，不影响普通文章。

项目预览会说明自己的范围：OSPF 的地址与配置在本地计算，应用、下发与 Ping 是模拟回执；配送和成本是交互示意；流程导览不会真正启动虚拟机或向外发布内容。

## 快速开始

推荐 **Node.js 24**，项目最低要求为 22.13。使用 npm 与已提交的锁文件，克隆公开源码无需登录。

```sh
git clone https://github.com/1205240810/personal-homepage.git
cd personal-homepage
npm ci
npm run dev
```

访问终端显示的本地地址，默认是 `http://localhost:3000/`。开发模式自动编译文章目录；维护者本地若有 `content/drafts/*.md`，会额外显示标记为草稿的内容，工作台精选仍只展示正式文章。公开克隆不含这四篇待核对草稿，也不需要私藏室配置即可阅读和探索。

```sh
npm --prefix standalone/blackjack ci
npm --prefix standalone/stud ci  # 完整检查需要独立牌桌的测试依赖
node --experimental-strip-types scripts/check-band.ts   # 四键接唱、链接、乐器音色和角色动画
npm run check:studio   # 算法、工具、装配、视频清单与游戏复盘
npm run check          # 编译内容、类型检查、世界/文章/项目/游戏、21 点与梭哈回归
npm run build          # Sites / Cloudflare 正式构建，仅含已发布文章
npm run build:preview  # 私有审阅构建，可包含本地草稿
npm run build:node     # 独立 Node 服务端构建，仅含已发布文章
npm run start:node     # 运行 Node 构建产物，默认监听 127.0.0.1:3000
npm run maps           # 场景配置变更后，同步 Tiled 地图
```

灯阵组件回归复用 `standalone/blackjack` 锁定的 Vitest、jsdom 与 Testing Library，可单独执行 `npm run check:pulse-ui`；测试不连接外部服务。

首次克隆并安装根目录、`standalone/blackjack` 与 `standalone/stud` 依赖后即可运行 `check`；其前置脚本会生成被 Git 忽略的文章索引。`build:preview` 只用于私有审阅。`noindex` 不是访问控制，网站访问范围由托管设置决定。

`build:node` 输出 `dist/standalone/`，可通过 `PORT` 环境变量修改运行端口。服务器部署应在前方配置反向代理，并用进程服务管理启动与重启；具体目录、配置、验证与回滚步骤见 [自有服务器部署](docs/SELF-HOSTING.md)。`npm start` 仍是原 Sites 流程使用的 Wrangler 开发命令，不是 Node 生产服务命令；两种构建目标应分别构建、分别发布。

### 单独运行林间小院

```sh
cd examples/forest-courtyard
npm ci
npm run dev
```

打开 `http://127.0.0.1:5173/`。它有自己的依赖、锁文件和内置教学文章，无需启动主网站，也不依赖原博客后台、Sites 或私藏室配置。

也可以在根目录运行 `npm run example:forest`、`npm run check:forest`、`npm run build:forest`；首次仍需在案例目录安装依赖。

## 页面与实现入口

| 地址                       | 内容                   | 主要文件                                                             |
| -------------------------- | ---------------------- | -------------------------------------------------------------------- |
| `/`                        | 机甲画集、作品与选读   | `components/home/arrival.tsx`、`components/home/mechanism.tsx`       |
| `/workbench`               | 直接阅读与项目试用     | `components/home/project-library.tsx`                                |
| `/lab`                     | 五个算法实验           | `components/studio/lab/`、`lib/studio/algorithms.ts`                   |
| `/forge`                   | 机甲装配与设计图       | `components/studio/forge/`、`lib/studio/forge.ts`                     |
| `/tools`                   | 十一件本机工具         | `components/studio/tools/`、`lib/studio/tools.ts`                     |
| `/videos`                  | 影像作品与本机预览     | `components/studio/videos/`、`lib/studio/films.ts`                    |
| `/journey`                 | 人生航迹与赛场回顾     | `components/studio/journey/`                                         |
| `/games/behind`            | 游戏幕后与交互复盘     | `components/studio/behind/`、`components/games/atlas/review.tsx`       |
| `/archive`、`/posts/:slug` | 文章目录与独立正文     | `lib/content/source.ts`、`content/`                                  |
| `/projects`                | 项目列表与源链接       | `content/data/projects.json`                                         |
| `/about`                   | 简介、教育、经历与荣誉 | `content/data/profile.json`、`awards.json`                           |
| `/explore`                 | 云上庭院与回声探索     | `lib/world/registry.ts`、`engine.ts`                                 |
| `/games`                   | 游戏室与游戏选择       | `lib/games/catalog.ts`、`components/games/game-room.tsx`             |
| `/games/holdem-lab`        | 德州扑克练习与复盘     | `lib/games/holdem-*.ts`、`components/games/`                         |
| `/games/blackjack`         | 标准 21 点与休闲对局   | `standalone/blackjack/`                                              |
| `/games/sudoku`            | 九间数独与推理教练     | `standalone/sudoku/`                                                 |
| `/games/yahtzee`           | 快艇骰子与 AI 对局     | `standalone/yahtzee/`                                                |
| `/games/stud`              | 双人五张梭哈与复盘     | `standalone/stud/`                                                   |
| `/games/signal-pulse`      | 三十关灯阵             | `lib/pulse-puzzle.ts`、`components/home/pulse-game.tsx`              |
| `/games/circuit-repair`    | 线路检修旋转解谜       | `lib/games/circuit-repair.ts`、`components/games/circuit-repair.tsx` |
| `/games/mech-sweeper`      | 机甲扫雷               | `lib/games/mech-sweeper.ts`、`components/games/mech-sweeper.tsx`     |
| `/games/fault-finder`      | 故障排查推理           | `lib/games/fault-finder.ts`、`components/games/fault-finder.tsx`     |
| `/games/life`              | 生命游戏沙盒           | `lib/games/life.ts`、`components/games/life-sandbox.tsx`             |
| `/games/langton`           | 朗顿蚂蚁               | `lib/games/langton.ts`、`components/games/langton.tsx`               |
| `/games/sand`              | 落沙模拟               | `lib/games/sand.ts`、`components/games/sand.tsx`                     |
| `/games/laser`             | 光线反射               | `lib/games/laser.ts`、`components/games/laser.tsx`                   |
| `/games/flow`              | 连线解谜               | `lib/games/flow.ts`、`components/games/flow.tsx`                     |
| `/games/hashi`             | 数桥                   | `lib/games/hashi.ts`、`components/games/hashi.tsx`                   |
| `/games/maze`              | 迷宫竞速               | `lib/games/maze.ts`、`components/games/maze.tsx`                     |
| `/games/rulewords`         | 改写规则               | `lib/games/rulewords.ts`、`components/games/rulewords.tsx`           |
| `/games/timeloop`          | 时间回溯               | `lib/games/timeloop.ts`、`components/games/timeloop.tsx`             |
| `/games/chess`             | 国际象棋               | `lib/games/chess.ts`、`components/games/chess.tsx`                   |
| `/games/go`                | 围棋                   | `lib/games/go.ts`、`components/games/go.tsx`                         |
| `/games/hanami`            | 花街七席卡牌对局       | `lib/games/hanami*.ts`、`components/games/hanami/`                    |
| `/games/gomoku`            | 五子棋                 | `lib/games/gomoku.ts`、`lib/games/gomoku-ai.ts`、`components/games/gomoku.tsx` |
| `/games/quoridor`          | 步步为营               | `lib/games/quoridor*.ts`、`components/games/quoridor*.tsx`            |
| `/games/expedition`        | 丝路远行               | `lib/games/expedition*.ts`、`components/games/expedition/`            |
| `/games/bazaar`            | 刺桐市集               | `lib/games/bazaar*.ts`、`components/games/bazaar/`                    |
| `/games/glaze`             | 琉璃坊                 | `lib/games/glaze*.ts`、`components/games/glaze/`                      |
| `/games/brocade`           | 锦绣织造               | `lib/games/brocade*.ts`、`components/games/brocade/`                  |
| `/games/junqi`             | 军棋（两人陆战棋）     | `lib/games/junqi*.ts`、`components/games/junqi*.tsx`                  |
| `/vault`                   | 主人私藏入口           | `lib/private-vault/`、`app/api/vault/`                               |

文章 ID、公开 slug 与地图坐标相互独立。移动或重画书架不会改变文章地址；新增文章自动进入对应栏目。

全部游戏均提供「规则与玩法」入口，联机页面显示各自的联机规则。桌面展开页内说明，手机打开可关闭的规则浮层；按 ? 切换、Esc 收起，阅读时不会误触背后的游戏快捷键。

花街七席以茶楼七位宾客和各自偏爱的礼物为主题，配有宾客插画、礼物图标和送礼动效。提供五档 Worker AI 和双人联机，每轮各用一次藏、舍、赠、比；轮末按青睐分值 11 分优先、其次四位宾客青睐判胜。AI 只依据当时可见信息推演，联机由服务器保管手牌与弃牌，藏牌在轮末公开。

五子棋提供十档 Worker AI 或双人同屏，可选黑棋禁手；支持悔棋、提示与认输，难度和对局记录保存在当前浏览器。

国际象棋的难度，以及围棋的棋盘、难度与让子，会通过当前浏览器的 `tscjj-pref:*` 设置记忆恢复。围棋恢复的设置在重新开局时生效；加载期间刚做出的选择优先于旧偏好。损坏或不合法的设置会回到有效值，存储不可用时仍可正常游玩。

围棋开局按界面选定的棋盘、难度与让子生效，页面加载完成前的选择也会保留；九路棋盘最多让五子。AI 开局跳过远离棋子的一、二线孤立点，保留近处接触与提子候选。对局可开启形势判断，查看黑方胜率、已计贴目的目差估计、归属图和胜率走势；胜率与目差取自同一批模拟。AI 自动认输结合连续低胜率、目差与对局手数判定，入门两档不认输，也可手动关闭，开关设置保存在当前浏览器。判断为蒙特卡洛估计，正式结果仍以数子确认。

国际象棋与围棋在桌面按页头、工具栏和提示区后的实际剩余高度调整棋盘；矮屏保留可操作尺寸并允许滚动，手机保持棋盘随容器宽度显示。新游戏页只显示一处主标题，重复的内部标题保留给读屏；窄屏控件可换行，按钮与下拉框至少高 44px。

游戏室和各游戏的导航随站点切换黑白主题。牌桌、棋盘和插画保留各自的配色。

连线解谜、数桥、光线反射、迷宫竞速、规则改写与时间回溯使用内嵌结算卡，完成后保留棋盘供复盘，并提供对应的重玩、换题或下一关操作；从结算卡继续时焦点回到棋盘，可直接接着用键盘操作。胜负提示区、快捷键与减少动效设置保持可访问。

```mermaid
flowchart LR
  A[Markdown / 旧文 HTML / 档案数据] --> B[内容编译与 ContentSource]
  B --> C[React：工作台、目录、正文]
  D[SceneDefinition：场景、节点、入口] --> E[Phaser：移动、碰撞、场景动效]
  E -->|WorldAction| C
  C -->|暂停、恢复、进入场景| E
```

主站使用 React、TypeScript、Vinext / Vite、Phaser 与 Tiled JSON，可构建为 Cloudflare Worker 或独立 Node 服务端。Phaser 只在探索页按需加载；首页和直接阅读入口不必启动世界。游戏室使用轻量目录，各游戏通过独立路由接入；规则计算、AI 策略与 React 界面分开维护，不搭通用插件系统。详见 [游戏室与扩展](docs/GAMES.md)。

联机入口分别为 `/games/gomoku/online`、`/games/go/online`、`/games/blackjack/online`、`/games/holdem-lab/online`、`/games/hanami/online`、`/games/quoridor/online`、`/games/expedition/online`、`/games/bazaar/online`、`/games/glaze/online`、`/games/brocade/online` 与 `/games/junqi/online`，也可从对应单机页进入。开发时另开终端运行 `npm run play:server`；正式 Node 构建包含独立的 `play-server.mjs`，需要按[联机部署说明](docs/SELF-HOSTING.md#联机对战服务)启用服务与 WebSocket 反代。房间保存在内存中，服务重启会结束对局；围棋、五子棋、花街七席、步步为营、丝路远行、刺桐市集、琉璃坊、锦绣织造和军棋暂不计时、不支持观战，21 点与德州每步限时 30 秒，掉线期间计时继续。

## 仓库结构

```text
app/                         页面与服务端接口
components/home/             首页、机甲画集、工作台、项目预览、灯阵小游戏
components/games/            游戏室、独立游戏界面与计算 Worker
components/studio/           工作台分区、影像、航迹与游戏复盘示例
lib/studio/                  算法、图像、工具、机甲配置与作品清单
components/world/            探索界面、回声线索与阅读面板
lib/content/                 内容读取接口；generated.json 由脚本生成
lib/games/                   游戏目录、扑克规则、牌力评估与策略复盘
lib/multiplayer/             联机房间、客户端、服务端规则和各座位视图
components/play/             联机大厅与各游戏的联机界面
server/play/                 独立 WebSocket 服务入口
lib/world/                   场景注册、角色、导航、碰撞、环境动效
lib/music/                   首页播放列表与庭院的 Web Audio 配乐
lib/private-vault/           私藏室服务端逻辑；密文数据仅本地保存
content/                     公开文章、档案与项目数据；本地草稿被忽略
public/                      场景美术、音乐、正文资源、Tiled 地图
scripts/                     场景与人物渲染、内容编译、导入、地图生成与检查
docs/                        维护、来源、设计记录与验收说明
examples/forest-courtyard/    早期林间小院的独立学习案例
```

|          | 当前主页                          | 林间小院案例                     |
| -------- | --------------------------------- | -------------------------------- |
| 目的     | 持续维护的个人网站                | 理解交互空间的教学项目           |
| 启动     | 根目录 `npm run dev`              | 案例目录 `npm run dev`           |
| 内容     | 真实公开文章、档案与项目          | 三篇教学笔记与两个已公开项目外链 |
| 路由     | 服务端页面与 API                  | 浏览器 Hash 路由                 |
| 构建     | Vinext + Cloudflare Worker / Node | Vite 静态产物                    |
| 相互关系 | 不加载案例代码和资源              | 不导入主站源码，不连接主站接口   |

案例目录已从主站 TypeScript 检查范围排除，其资源不在主站 `public/` 中。两边各自检查和构建，修改教学案例不会自动改变线上场景。

## 维护与历史

常见修改先从 [内容与世界维护](docs/MAINTENANCE.md) 查找入口。提交、拉取和恢复旧版本见 [GitHub 维护说明](docs/GITHUB-MAINTENANCE.md)。**推送 GitHub 只保存源码，不会自动更新腾讯云或 Sites 网站。** 主站包含服务端接口，不能直接当作 GitHub Pages 静态站发布。

- [`archive/forest-courtyard`](https://github.com/1205240810/personal-homepage/tree/archive/forest-courtyard)：经过隐私清理的早期林间小院快照。
- [`archive/river-journey`](https://github.com/1205240810/personal-homepage/tree/archive/river-journey)：经过隐私清理的后续河谷漫游快照。
- `examples/forest-courtyard/`：从林间小院提取、适配后的可维护教学副本，保留原场景逻辑与美术，并非完整旧站的逐字复制。

隐私清理改变了历史提交编号，历史定位请使用以上标签。原始备份、`content/drafts/*.md`、`lib/private-vault/archive.encrypted.json`、`.env*`、`.dev.vars*`、依赖和构建产物不进入 Git。私藏室的运行条件与当前配置限制见 [私藏室维护](docs/PRIVATE-VAULT.md)，普通文章维护不需要运行重新加密脚本。

## 来源与许可

参考项目、依赖与 Kevin MacLeod 的背景音乐署名见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。博客原文保留来源链接。第三方组件和音乐遵循各自许可证；这不等于仓库内全部原创代码、美术及文章已获统一开源授权。

本次梭哈与三十关灯阵的改动和验证见 [更新记录](docs/STUD-PULSE-UPDATE.md)。
