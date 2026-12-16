# 游戏浏览器验收

`scripts/check-games-browser.mjs` 从游戏目录读取路由。每款游戏使用独立的浏览器存储，联机时再打开一个独立玩家。脚本只接受本地站点地址。请使用测试中继，避免把测试房间建到正式服。

## 准备

使用项目支持的 Node.js，先执行 `npm ci`。验收另外需要 Playwright CLI 和本机浏览器。本次使用 `@playwright/cli@0.1.25` 和 Microsoft Edge。可在临时目录安装命令行工具，不改项目依赖。

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" @playwright/cli@0.1.25
export PLAYWRIGHT_CLI="$qa/node_modules/.bin/playwright-cli"
export PLAYWRIGHT_BROWSER=msedge
```

默认浏览器是 Chrome。已安装 Chrome 时可设置 `PLAYWRIGHT_BROWSER=chrome`。

开发环境在另一个终端运行 `npm run dev -- -H 127.0.0.1 -p 3480`。联机页面会连接同一主机的 3100 端口。以下命令单独启动本机测试中继，临时放宽同一来源的房间数量限制，方便连续测试全部游戏。结束后按 Ctrl+C 关闭。正式环境保留原有配置。

```sh
node --experimental-strip-types --input-type=module -e "
import { startPlayServer } from './server/play/main.ts'
import { RoomHub } from './lib/multiplayer/hub.ts'
import { GAME_MODULES } from './lib/multiplayer/games.ts'
await startPlayServer({
  host: '127.0.0.1', port: 3100,
  hub: new RoomHub(GAME_MODULES, { roomsPerIp: 80, idleMs: 15000 })
})"
```

使用本地生产构建时，按 [自托管说明](SELF-HOSTING.md) 将同源的 `/play/ws` 转发到测试中继，再把下方地址换成本地代理地址。测试期间避免重启服务或触发热更新。

## 运行

```sh
site=http://127.0.0.1:3480
run() { node --experimental-strip-types scripts/check-games-browser.mjs "$site" "$@"; }

run solo 390 default
run solo 1280 tech
run online 1280 tech
run online 390 default

# 也可以只复查指定游戏
GAME_SCREENSHOTS=1 run solo 320 tech go sudoku
run online 390 default blackjack holdem-lab
```

参数依次为模式、视口宽度、主题和可选的游戏 ID。小于 640 像素时启用触屏和移动视口。联机的第二位玩家始终使用另一种主题和相反的设备尺寸。每次执行都会在 `output/playwright/games-check/` 下按模式、宽度和主题写入逐款 JSON。同配置复测会覆盖该游戏的旧结果。任一失败时进程以非零状态退出。设置 `GAME_SCREENSHOTS=1` 可保存单机操作后的视口截图。

## 游戏室目录与首屏插画

在本地生产构建上单独检查目录。把 `site` 指向正在运行的本机地址。此脚本不会创建联机房间。

```sh
"$PLAYWRIGHT_CLI" -s=arcade open "$site/games" --browser "$PLAYWRIGHT_BROWSER"
"$PLAYWRIGHT_CLI" -s=arcade run-code --filename scripts/browser/arcade.js
"$PLAYWRIGHT_CLI" -s=arcade close
```

返回 `[390,1280]` 表示手机和桌面场景均通过。脚本模拟慢速响应，检查刷新、前进和后退、按搜索结果随机开局、`#online` 旧书签和《晴空尸潮》别名。点「返回游戏室」后会核对筛选结果，在支持浏览器导航记录的环境里还会检查列表滚动位置。

脚本会检查切换分类时第一款游戏是否被遮住、关闭「最近玩过」时键盘焦点是否回到原处，以及手机横屏和桌面端的《晴空尸潮》入口会不会随最近记录变化而移动。在 320 像素宽的视口中，会打开《快艇骰子》的「留骰练习」，检查对话框宽度和返回对局后的焦点。

暗牌 21、快艇骰子、绯夜五张梭哈、九间数独、德州、花街七席和刺桐市集的首屏插画会按视口核对，确认只请求匹配的尺寸和场景，每张一次且可解码。

替换 `public/art/arcade/atlas/` 下的原画后，运行 `node scripts/prepare-arcade-images.mjs` 更新 `web/` 中的网页版本。离线版继续使用完整图集。

## 覆盖范围

- 共用界面检查页面响应、主题、规则面板、弹窗焦点恢复、整页横向溢出、图像加载、重复 ID、无效的 SVG 引用与辅助功能关联、浏览器异常和错误日志。
- 逐款打开「上手练习」，先选错，再重做并答对。检查题目插图、答案反馈与解答图是否变化。在联机房间额外核对开场说明。
- 单机逐款执行真实操作，包括落子与回应、出牌、投骰、解谜和模拟运行。数独、骰子、落沙、光线反射、改写规则和时间回溯还会刷新检查存档。花街七席遇到 AI 先赠礼时先回应礼盘，再验证自己的第一回合。新增游戏缺少操作用例时会报错。
- 联机逐款建房、通过邀请地址或房间码加入、执行操作并核对双方状态更新，再刷新房主页面验证回到原座位。围棋会继续检查悔棋、双方停一手、确认点目与换色重赛。21 点和德州同时检查中继发送的私牌可见范围。测试不把原始 WebSocket 报文写入结果。
- 这些检查覆盖主要操作。完整规则、计分、超时、延迟操作等另由 `npm run check` 验证。移动视口模拟无法覆盖所有真机浏览器，也需人工查看排版、可读性和触控手感。
