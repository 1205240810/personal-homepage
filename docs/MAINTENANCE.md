# 内容与世界维护

## 添加一篇文章

已审核文章放在 `content/posts/`；未确认内容先在 `content/drafts/` 起草，该目录下的 Markdown 被 Git 忽略，仅保存在本地。文件名可以改，`id` 与 `slug` 一经发布应保留。每次启动或构建自动整理内容；不需要改书架坐标。

```md
---
id: a-stable-content-id
slug: a-stable-public-url
title: 文章标题
date: 2026-09-07
chapter: graduate
status: draft
tags: [工程实践]
summary: 用一句话说明这篇文章讨论什么。
---

## 问题从哪里开始

正文。
```

`chapter` 为 undergraduate / graduate / life；`status` 为 draft / published。核对通过后，将文件移到 `content/posts/` 并改为 published，运行 `npm run check` 和对应部署目标的构建命令：Sites 使用 `npm run build`，Node 使用 `npm run build:node`。直接地址为 `/posts/a-stable-public-url`。公开正文图片放在 `public/content-assets/`，引用 `/content-assets/文件名`。

开发与 `build:preview` 可以加载本地草稿，正式构建排除草稿。公开仓库不提供那四篇未确认草稿，首次克隆时没有真实草稿也能运行检查；草稿隔离由临时测试文章验证。草稿的未公开图片也应留在本地，不能提前放进 `public/`。

HTML 旧文集中在 `content/articles/cnblogs.json`。复杂代码、表格、公式保持清理过的 HTML，不强制转换 Markdown。编译时清除脚本及事件属性，已迁入文章之间的精确原文链接映射到本站。未迁入的历史链接保留原地址。

个人档案与荣誉在 `content/data/profile.json` 和 `awards.json`。修改日期/学校/奖项必须有用户确认或原始来源；不把私人联系方式或未核实奖项加入公开内容。

身份展示统一使用昵称「徒手拆机甲」。README、页面正文、标题与描述、档案数据和迁入文章中的作者署名均按此维护。重新导入旧文时也要替换作者真名，连同含姓名的标题锚点、图片替代文本及摘要一起检查；不因原文曾公开而恢复实名。

荣誉按本科 / 研究生平行展示。日期可以仅到年，不自动补齐月份；京东百强为用户确认的 2022 年本科记录，华为杯仅确认研一阶段。`competition` 和 `result` 分列，保持相同字号与权重。

云上庭院的建筑、站位和碰撞范围由 `scripts/courtyard/` 的 Blender 模型导出到 `lib/world/courtyard/*.json`。在 `lib/world/registry.ts` 为各节点配置名称、提示和动作。角色走到 `x/y` 站位，标记和特效对准 `effectPoint` 对应的物件。切换房间时等待场景就绪后再开放操作，阅读时人物停步，关闭面板后可以从原位继续。

## 接入新内容与场景

- 首页、工作台和探索页共用文章数据源。首页和工作台选读只取正式文章。栏目自动收录新增内容，游戏入口统一到 `/games`。
- `lib/world/registry.ts` 将模型数据与互动节点合成 `SceneDefinition`。`walkable` 指定可通行多边形，`obstacles` 指定障碍，`stairs` 标出台阶，`playerScale` 控制人物比例。节点与出生点必须可通行。`returnTo` 指定上一层及返回站位。
- 五个场景采用固定正交俯角，背景为 2560 × 1440 的 WebP，逻辑坐标范围为 1600 × 900。改变地形时按[建模与导出说明](design/expedition.md)重新生成场景、坐标和缩略图。调整交互点时同步检查模型中的站位 ID 和注册表里的节点 ID。
- 运行 `npm run maps` 同步 Tiled 导出，再运行 `npm run check`。不能只编辑导出地图而不同步注册表。
- 内容动作使用 open-content / open-collection / open-projects；场景内的原有轻量小游戏使用 open-game，独立游戏室使用 open-arcade，场景连接使用 enter-scene。inspect / discover 只承接小反馈，任何内容均不依赖游戏完成。
- `npm run check` 验证重复 ID、入口、出生点、节点可达性、文章引用、草稿隔离与 Markdown 自动收录。

## 官方备份迁移

从博客园后台使用[官方备份](https://www.cnblogs.com/cmt/p/17240655.html)。原始 ZIP / SQLite / JSON / XML 应保存到被忽略的 `content/backups/`，不要放进 public 或提交到仓库。

取得实际备份后先检查结构和文章数量，再转换为 `content/articles/cnblogs.json` 的字段：id、slug、title、chapter、date、publishedAt、status、tags、summary、format、sourceURL、html。保留官方文章 ID，现有三篇用 ID 去重，保留已经公开的 slug。

必须逐项核对：文章总数、标题/日期/标签、图片下载结果、公式、代码块、表格、内部链接。备份中草稿仍标 draft；不能按文章是否存在推断已发表。输出迁移报告后才更新正式包。2026-09-08 已完成74篇公开文章抓取迁移，并取得79篇官方SQLite备份。额外5篇保持私藏，不进入本管线。完整原文/代码/公式/表格核对见 docs/cnblogs-public-audit.json。

已提供保守的官方 SQLite 检查器：

```sh
node scripts/inspect-cnblogs-backup.mjs /path/to/official-backup.db
```

它保留原始文件和 SHA-256，核对官方 blog_Content 表，只提取访问权限为公开的文章到被忽略的 review.json。**不会自动修改站点文章**。已迁入的 ID 带出既有标签与地址；新记录一律待核对。官方 SQLite 阅读器中没有可靠的已发表状态或标签映射，不能把访问权限 0 当成已发表。依据：[官方客户端固定版本](https://github.com/cnblogs/vscode-cnb/blob/3838c373338ad5a1376cb6223000e6e2b61d4890/src/service/blog-export/blog-export-post.store.ts)。JSON/XML 待取得实际备份再添加适配，避免猜测字段丢内容。

## 状态、动效与排障

探索状态保存在本机 `mecha-archive-world-v1`。同一布局下优先恢复原位，位置失效时在 48 个逻辑单位内寻找落脚点。找不到时回到当前场景起点。地形变化导致旧位置不再兼容时提高 `layoutVersion`，让角色从场景起点出发，保留有效的访问记录、回声和小游戏成绩。私藏室存档重新打开时回到旧纸库的书柜旁。旧字段 `exploration` 仅用于存档兼容。

开启系统的减少动态效果选项后，场景跳过淡入淡出、镜头缓动和唤醒动画。失焦或打开阅读面板时清空方向输入，停步保存坐标。浏览器禁用本机存储时仍可探索，刷新后进度可能丢失。

地图载入失败仍可从上方直接阅读，或访问 `/archive`、`/projects`、`/about` 与 `/posts/:slug`。

## 游戏室与浏览器游戏

首页精选、工作台与主导航均可进入 `/games`。`lib/games/catalog.ts` 维护稳定游戏 ID、名称、说明、独立地址、分类、控制说明与预计游玩时长。新增游戏需完成独立页面与实际玩法，再加入目录，不显示未配置内容的假入口。具体模块边界与检查步骤见 [游戏室与扩展](GAMES.md)。

游戏室提供单机、联机对战和今日挑战。目录分组、简述和别名在 `components/games/arcade-directory.tsx` 的 `shelves` 中维护。灯阵复用 `PulseGame` 与三十关数据。通用游戏页共用 `GamePageFrame` 与 `components/games/games.css`，独立灯阵适配样式为 `signal-pulse.css`。

试作间的 `arcade-terminal` 是可达的街机角，执行 `open-arcade`。离开世界前先清空方向输入、暂停并保存人物位置，再打开 `/games?from=explore`。选择游戏时继续携带 `?from=explore`；返回游戏室保留该参数，「返回机甲」只跳转 `/explore`，不附加 scene 参数覆盖原存档。新增这种跨页面入口时，必须一起检查浏览器后退、手机触控与返回后的停步状态。

德州扑克支持 2–9 人自定义桌、小盲、大盲和每席初始筹码，全部筹码为虚拟数值。发牌、合法行动、多人底池及边池结算、牌型比较、AI 与逐决策复盘由浏览器运行；AI 不读取其他人的隐藏底牌，也不调用联网大模型。对手的四种风格与全局难度分离，桌况和难度在下一手生效。背景音乐为原创 Web Audio 编曲，行动语音使用设备声音；两者与音效独立、默认关闭，页面隐藏、暂停与离开时停止。

复盘按行动时的公开快照推断范围，共享抽样比较合法候选动作，给每个实际选择标注模型评分、推荐尺度、相对损失与误差。早期街使用权益实现和再加注风险折价，估值接近时选择较少投入的稳健动作；抽样误差与启发式模型预留分别展示。它是一轮响应近似模型，不应宣传为严格 GTO 求解、多轮真实 EV 或精确最优频率。修改牌型、全下、边池、加注重新开放或评分逻辑须运行相应规则与信息隔离检查。

自定义桌沿用 `tscjj:holdem-practice:v2` 并在新手牌记录中追加桌况，旧五人桌记录与旧单挑 `tscjj:holdem-practice:v1` 原样保留。记录保存累计手数、盈利手数、虚拟筹码净变化及最近八手的底牌、公共牌和复盘；不恢复进行中的对局。记录与文章数据、机甲存档分开，不随 GitHub 同步。隐私模式或存储不可用时仍可开局，分享地址不携带个人记录。详见 [游戏室与扩展](GAMES.md)。

## 项目、美术与音乐

公开项目维护在 `content/data/projects.json`，保留源链接、描述核对日期和实际演示地址。

场景背景和缩略图在 `public/art/courtyard/`。首页按显示尺寸加载 `public/art/guardian-960.webp` 或 `public/art/guardian.webp`，精选作品封面在 `public/art/folio/`。画集由 `components/home/mechanism.tsx` 处理，第二幅为机甲头部拆解图，后五幅在 `lib/arrival-art.ts` 中维护。详见[首页插画和验收说明](design/folio-art.md)。

黄斗篷旅人使用四张八向图集 `public/art/explorer/hiker-*.webp`。步态随实际移动距离推进，另有起步、收步与楼梯动作。修改 `lib/world/jointed-player.ts` 中的步幅、脚底锚点或帧编号后，用 `scripts/render-explorer.mjs` 重绘图集。详见[旅人动作说明](design/explorer.md)。

工作台当前有六个项目，按网络工程、数据与算法、效率工具分类。`lib/workbench-projects.ts` 定义项目与展示类型的映射，`components/home/project-library.tsx` 负责选择目录、预览外壳和源码/演示入口。新增项目应先在 `content/data/projects.json` 记录已核实的描述和源链接，再决定是否有足够素材制作交互预览；没有真实实现依据时只做项目导览。

OSPF 与相册预览在 `components/home/project-workbench.tsx`。OSPF 规划函数在 `lib/project-preview.ts`；相册样本在 `content/data/album-preview.json`，照片在 `public/art/album`。保留原始规则标签和分值，不把规则标签宣传成准确语义识别。地址规划真实本地计算，应用、下发及 Ping 明确为模拟回执。配送路径与日均成本的本地计算在 `lib/workbench-demos.ts`；网络仿真和创作流程的文字导览维护在 `lib/workbench-projects.ts`。

灯阵定义在 `lib/pulse-puzzle.ts`，界面在 `components/home/pulse-game.tsx`。30 关分六阶段，前八关 4×4，后续为 5×5；原十二关的稳定 ID、棋盘和最短步数保留，追加十八关，最短解逐步增加到十五步。新增关卡必须验证可解性与 `par` 最短步数，不能只凭视觉决定难度。`npm run check` 包含求解、边界和重复点击检查。提示、撤回与重来不影响内容访问；关卡、撤回历史、提示次数、完成统计及最佳步数自动保存在当前浏览器；扩关必须保持原 ID，以兼容旧存档。

探索页的《云上回声》由 `lib/music/courtyard-score.ts` 用 Web Audio 实时合成。`components/world/courtyard-music.tsx` 负责开关、切换场景、阅读时降低音量和后台暂停。音量保存在 `courtyard-volume`。每次进入由访客点扬声器开启。

首页播放列表在 `lib/music/playlist.ts`，音频放在 `public/audio/`（建议 96–128 kbps MP3）。音量保存在 `mecha-music-volume`，当前曲目与进度保存在 `mecha-music-state`。每次打开页面均由访客主动播放。只能加入允许网站使用的曲目（CC0、CC BY、公有领域录音等），增删曲目时同步 `THIRD_PARTY_NOTICES.md` 授权记录。

公开抓取导入器：`node scripts/import-cnblogs-public.mjs 已审核目录`。它只接受本次核实的74篇公开清单，校验原文/图片SHA-256，将原始抓取另存ignored备份并输出迁移清单。不能对私人导出使用。6 张源图无法取回，原始存档仍保留缺失说明。阅读页用[带标记的补绘](../lib/content/reading-figures.ts)说明这 6 处及矩阵文章的 6 段损坏图片标记。另有两篇旧题解从存档中的 MathML 还原了 84 处行内公式，比赛题解中两处被旧版 KaTeX 样式隐藏的原图和公式也已恢复，见[导入处理](../scripts/article-math.mjs)。再次导入后请核对图例与段落顺序。另有 1 篇源正文仅字母 S，保持原状。3个旧链接404、25个403未能验证，原链接保留。私藏室规则见 PRIVATE-VAULT.md。

## 手机适配

工作台先呈现六个项目的分类、选择与预览，再列出文章、游戏室与探索入口。手机上选择项目后在列表下方直接试用。游戏目录随视口从三列切换为两列、单列。改版时检查窄屏下的项目切换、输入控件、游戏按钮、灯阵和键盘焦点顺序，避免横向溢出。

从目录打开文章后，可以返回原筛选和滚动位置。探索菜单和摇杆可折叠，窄屏镜头跟随旅人平移。改变横竖屏、布局或镜头后，检查地标、画面边缘的方向提示和角色脚下的路径是否对齐。`scene` 参数仅在进入时使用一次，刷新后恢复最新位置。

## GitHub 与学习案例

源码现维护在公开仓库 [1205240810/personal-homepage](https://github.com/1205240810/personal-homepage)。公开提交及历史不包含实名、未确认草稿和私藏档案数据；原始历史另作私有备份。提交与历史恢复见 [GitHub 维护说明](GITHUB-MAINTENANCE.md)。推送源码不会自动更新线上网站，也不会改变 Sites 的访问范围。

`examples/forest-courtyard/` 保存独立适配的旧林间小院，入口见其 [README](../examples/forest-courtyard/README.md) 和 [学习指南](../examples/forest-courtyard/LEARNING_GUIDE.md)。它使用单独的 Vite 配置、依赖锁文件、教学文章和地图，不导入当前站点代码。根目录的 `example:forest`、`check:forest`、`build:forest` 只是便利命令；修改案例不会改变当前机甲场景。

暗牌 21 在 `standalone/blackjack/src` 维护，避免直接修改宿主的 `generated` 目录。其独立测试与构建需在该目录运行；宿主的开发、检查、构建前会自动同步十七个运行文件。标准玩法的纯规则、教练与教程分别维护在 standardGame、standardSolver 和 StandardBlackjackGame；改动旧休闲求解器时先重新生成内联 Worker。详细步骤见 [暗牌 21 接入说明](BLACKJACK.md)。

九间数独、快艇骰子与绯夜五张梭哈分别在 `standalone/sudoku`、`standalone/yahtzee`、`standalone/stud` 维护。主站会自动同步十九个运行文件，生成目录不直接编辑。三者都有独立 Vite/Vitest 配置和锁文件；先在各目录安装依赖再运行根命令 `npm run check:trio`。修改骰子 AI 后重新生成 `worker-source.ts`，修改任一源码后更新对应便携 HTML；完整步骤见 [三款游戏接入说明](GAMES-TRIO.md)。
