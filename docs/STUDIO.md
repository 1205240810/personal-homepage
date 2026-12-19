# 工作台、影像与互动内容

网站共用顶部导航和黑白主题。「影像」是一级入口。「工作台」下的四个分区分别是项目演示、算法实验室、机甲制造局和工具箱。以下页面均可直接访问。

| 入口            | 可以尝试的内容                                                                 | 页面状态                                                                    |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `/videos`       | 翻看作品海报，选镜头放映，拖动声波，切换清晰度，保存带二维码的纪念票根         | `?film=world-execute` 等链接直达对应作品，`?preview=local` 进入本机试映室   |
| `/lab`          | 装行囊、编辑地形比较 Dijkstra 与 A*、给浮岛架桥、Nim 对弈、退火巡回            | `?experiment=pack`、`path`、`bridges`、`nim` 或 `anneal`                    |
| `/forge`        | 头部、机身、手臂和底盘各三种，共 81 种结构，加上配色、灯色、材质和编号         | 当前装配保存在浏览器的 `tscjj.forge.v1` 中，可导出 2400 × 1680 PNG          |
| `/tools`        | 图片处理、JSON、正则、时间戳、子网、拓扑、函数、矩阵、进制、Markdown、文本对比 | 如 `?tool=topology`。页内切换保留输入，刷新重置                             |
| `/journey`      | 六段学习与竞赛经历，可从「关于」进入                                           | `?year=2022#recap` 直接回顾合肥赛。四个选择展示原文记录的经过，成绩保持真实 |
| `/games/behind` | 在固定示例中查看迷宫走法、五子棋落点评分和数独推理                             | `?game=maze`、`gomoku` 或 `sudoku`。示例独立运行，不读写正式对局            |

## 预览与发布视频

《徒手拆机甲》用「对望、拆解、掌心」三张封面标记段落。《世末歌者 · 回应版》的「雨城、游鱼、黑胶、红伞」来自原片，词曲与演唱署名沿用片头。[《world.execute(me);》](https://tscjj.com/videos?film=world-execute) 收录相位版，原曲为 Mili，作词为 momocashew。作品使用成片的六个镜头、中文字幕和声音波形。首页与展厅优先展示最新作品，票根仍按收录顺序编号。

进入展厅只请求图片和页面资源，选择镜头或点击放映后才加载影片。开启省流量或网络估速较慢时优先取 480p，窄屏或中等网速默认 720p，其他情况默认 1080p。可以随时调整画质。结束后由观众决定重播或查看下一部。

**本机试映**　点「本机预览」，选择多个视频或把文件拖入放映区。浏览器通过对象 URL 播放并逐项取帧，可以改片名、类型、年份和简介，或把暂停画面设为封面。所有操作都在当前页面内完成，不会上传文件。刷新或离开将清空本机片单。

### 增加一部公开作品

1. 生成用于网页的 H.264 + AAC MP4，使用 `-movflags +faststart`。高清、流畅、省流三档使用相同的时间原点和时长，文件名以 SHA-256 前十位结尾。将成片传到服务器独立的媒体目录，按[部署说明](SELF-HOSTING.md#影像文件)检查 206 响应。原片、草稿和本机预览文件勿放入仓库或静态资源目录。
2. 从原片选择一张 16∶9 横幅、一张放映封面、一张小图和几张章节剧照，放到 `public/art/studio/films/`。横幅的中心对准主体，桌面版靠左部分会渐隐。可使用 `qrencode -l Q -m 4 -s 6 -t SVG -o public/art/studio/films/your-film-id.svg 'https://tscjj.com/videos?film=your-film-id'` 准备二维码。使用 SVG 时应声明宽高并保留四格白边。
3. 在安装 FFmpeg 的电脑上执行 `node scripts/film-waveform.mjs /path/to/encode.mp4`，可用环境变量 `FFMPEG` 指定程序路径。将输出的 192 个响度值写入 [film-levels.ts](../lib/studio/film-levels.ts)，用于声波进度和票根。无需把音轨放进网页。
4. 参照现有作品，在 [films.ts](../lib/studio/films.ts) 的 `films` 末尾加一项，保留已有的票根编号。填写唯一的 `id`、标题、类别、时长（秒）、高清帧率、简介、媒体与图片路径、响度数组及从 0 秒开始依次递增的 `chapters`。章节的 `at` 是点击时实际跳转的秒数。可选字段包括 `lowSrc`、`economySrc`、`credits`、用于站内搜索的 `aliases`、`ticketCode` 和同源中文 WebVTT `captions`。将字幕放在 `content/captions/your-film-id.zh.vtt`，片单填写 `/captions/your-film-id.zh.vtt`，路由会按 `text/vtt` 提供已收录的字幕。类型筛选随片单生成，链接格式为 `/videos?film=your-film-id`。
5. 运行 `npm run check:studio`，再检查两个主题、手机横竖屏、暂停后换画质、按镜头跳转、下载票根及扫码。需要本机离线放映时，**在构建前**将已发布的网页文件放在被 Git 忽略的 `public/media/films/` 下。正式构建使用干净的代码检出，视频由 Nginx 独立提供。

## 交互边界

- 背包、最短路、最小生成树和博弈论四篇旧文可在正文页展开实验。展开时才加载演示。合肥赛总结可跳到对应回顾。
- 机甲支持拖动旋转、方向键、加减缩放和 Home 复位。渲染器按需加载，WebGL 2 不可用时用同一几何数据进行软件绘制。软件绘制不包含全部光照效果。
- 工具箱在本机处理输入。图片可以导出 PNG、JPEG 或 WebP，拓扑图可导出 SVG。正则匹配在隔离的 Worker 内限时运行。Markdown 预览不执行内嵌 HTML，也不请求文中的外链图片。
- 迷宫单局结束后可回看实际走过的路线，包含折返。五子棋按落子前的棋形计算候选静态分，分值不代表胜率。数独按初始题面重新推理，步骤可能与玩家的填数顺序不同。示例和单局回看都不会更改比赛结果。

## 本地检查

在全新的代码目录先安装主站依赖，执行 `npm run precheck` 生成文章索引，再运行 `npm run check:studio`，检查路径、片单、算法、装配配置、工具和复盘逻辑。该检查也在 `npm run check` 中运行。要检查放映交互，在 Playwright CLI 中打开包含网页版视频的本地生产构建，再执行 `playwright-cli run-code --filename=scripts/browser/films.js`，覆盖手机和桌面宽度的分镜起播、三档切换、票根生成与退出释放。使用 `npm run build:node` 生成公开内容的本地构建，启动方式见[主站说明](../README.md#快速开始)。

数独回看的源文件在 [standalone/sudoku/src](../standalone/sudoku/src/)。改动后执行 `node scripts/sync-standalone-games.mjs` 和 `npm --prefix standalone/sudoku run build:portable`。在独立项目安装依赖后，运行 `npm --prefix standalone/sudoku test` 验证题库和回看。

浏览器验收时同时测试白色、黑色主题及窄屏。文件预览应使用临时测试片，切换或删除后检查媒体释放和网络请求。游戏室验收方法见[浏览器检查](GAMES-BROWSER.md)。
