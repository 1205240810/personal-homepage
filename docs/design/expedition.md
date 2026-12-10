# 林间栈道与机甲内舱

首页《林间沉睡》中的旅人沿木栈道进入机甲。外景用日光、苔藓和浅色装甲分开远近。室内沿用象牙色舱壁、黄铜、木材和青绿色仪表。黄色背包便于在阴影里找到角色。

## 资源与尺寸

用内置图像生成工具重绘五个场景。外景参考旧版 `public/art/mecha-isometric.webp`，内舱参考对应的 `public/art/interior-*-hd.webp`。原画在 [originals/expedition](originals/expedition)，网页读取 [WebP](../../public/art/expedition)。两者均为原生 1536 × 1024。提示词中的更高尺寸是生成时的期望值。导出保持原尺寸，用 sharp 按 91、89、87、85、83 依次尝试 WebP 质量，取首个小于 800,000 字节的版本。

外景的坐标与图片一致，内舱仍用 887 × 591 的逻辑坐标。人物、检修桥、街机柜、光效与场景标签单独绘制。画布随设备像素密度调整，限制高分屏的渲染负担。标签跟随镜头的实际投影，文字由浏览器排版。

## 交互与验收

- 点地面行走，点标记或「走到」里的目的地会靠近并互动。方向键或 WASD 可随时接手，Shift 快走。手动走近时用空格、回车、E 或屏幕提示互动。手机可展开摇杆。
- 按 M 或点「地图」直接换舱。地图上的「走到街机」会停在机台旁等确认，「游戏室」直接进入。Esc 关闭当前面板或停止行走。
- 调整原画后核对 `lib/world/registry.ts` 中的站位、物件位置、遮挡、出生点和地图编号。变更地形时更新布局版本，运行 `npm run maps` 和 `npm run check`。
- 用横屏和竖屏检查进出三扇舱门、返回位置、点击与键盘操作、移动中改道、摇杆取消、地图焦点、搜索后返回目录和从游戏室返回。私藏室沿用独立验证。

### 浏览器回归

按[浏览器验收说明](../GAMES-BROWSER.md)安装 Playwright CLI，在本机启动站点后运行下列命令。示例使用 3491 端口。脚本用五种窗口尺寸验证首屏主题切换、换舱、阅读、解谜和街机往返，截图保存在 `output/playwright/exploration/`。

```sh
mkdir -p output/playwright/exploration
"$PLAYWRIGHT_CLI" -s=exploration open http://127.0.0.1:3491/ --browser msedge
"$PLAYWRIGHT_CLI" -s=exploration run-code --filename scripts/browser/explore.js
"$PLAYWRIGHT_CLI" -s=exploration close
```

## 生成提示词

### 栈道

Rebuild this exact overhead playable environment in stunningly clear cinematic realism. Generate a single very high resolution 3:2 landscape image, ideally 3072 x 2048. Use the reference as an EXACT spatial blueprint. Keep its camera angle, original framing, every walkway centerline, the sleeping machine's pose, feet lower left, helmet upper right, and all three entrances in exactly the same positions. The art direction changes completely. It is a sunlit ancient cedar forest grotto in early morning, an exquisitely rendered physical architectural miniature seen from a high aerial orthographic camera. Monumental ivory robot asleep on its back among living moss and ferns. Smooth pale chalk ceramic armor with large elegantly designed curved plates, clean edges, dark graphite articulation, sparse weathering, a slim amber visor. Ancient trees and cliffs surround the clear continuous circular walking path. Lush moss, small patches of turquoise water, silver ripples, sunlit fern fronds. A bright warm beam of sunlight from upper left dapples the machine's face and torso and casts long distinct tree shadows. Cool deep jade shadows, silvery mist confined to the far edges. Shape hierarchy and spacious intentional detail. Strong natural photographic clarity, deep focus, no blur, no dithering, no painted outlines or pixel art, no gritty grain. The walkway is a well maintained broad light honey wood boardwalk with delicate dark railings, a few tiny amber guide lamps. Preserve all walking surfaces, most of all the right-hand paths and their branches. Make three unmistakable glowing amber doorway thresholds connected to that walkway: on the RIGHT of the helmet at 70% across 19% down, on the RIGHT side of the chest at 65% across 34% down connected by a short bridge, and a small freestanding arched workshop entry beside the right hand at 68% across 62% down. Keep open space for the visitor on the ring. Edge-to-edge scenery, no sky, no people, no lettering, no annotations, no UI, no symbols or borders. No weapons.

### 内舱通用部分

Rebuild the reference as one exceptionally crisp, premium architectural cutaway game environment. Landscape 3:2, largest available resolution, ideally 3072x2048. Treat the reference as an EXACT FLOOR PLAN. Keep its elevated orthographic camera, full room framing, entrance at bottom center, overall shape of walls, object placements and scale. Resolve all new details with lifelike photographic material clarity. Completely replace the muddy pixel art style. Picture a beautifully crafted physical miniature interior inside a sleeping ivory exploration robot reclaimed by a living cedar forest. Broad curved warm ivory ceramic wall panels, deep petrol blue metal cabinetry, satin brass hardware, warm natural wood, occasional lush living ferns, restrained glowing amber practical lights and precise cool cyan instruments. A shaft of soft natural daylight from upper left casts beautiful distinct diagonal shadows of leaves across large pale warm grey floor panels. Subtle age and patina, thoughtful modern industrial design, uncluttered large forms, strong silhouettes. Deep focus and excellent edge clarity everywhere. Make it luminous with rich shadow colors. Keep the wide central floor walkable and clear, bottom doorway wide open. Walls continue through all four edges, with a dark cutaway edge. No text, no annotations, no interface overlays, no people, no watermark, no tilt blur, no visual noise, no grain, no grungy textures, no dithering, no illustration outlines.

### 航迹室追加描述

This is the navigation cabin. A striking illuminated blue-green world map display fills the upper central console, a single tan leather pilot chair below it, exquisite analog gauges, framed botanical travel photographs and a brass globe on the left desk, and a well-lit paper chart and tiny gold trophy on the right desk.

### 旧纸库追加描述

This is the library. Floor to ceiling walnut bookshelves across the back, with a rolling ladder. An exquisite large architectural star chart on the left wall. On the right desk an outstretched pure white origami paper crane. The central reading pedestal is exactly the size and location in the reference, at 40–57% across, 43–63% down. A beautiful large open illustrated book and a faint cyan floating orrery above it. No other furniture in the middle.

### 试作间追加描述

This is the prototype workshop. A striking vertical luminous turquoise glass energy column at back center. Neat workbenches along the side walls, a precise soldering bench with copper circuit boards to the left and a bank of sleek scientific instruments next to a tiny palm-sized sleeping cream robot on the right workbench. No freestanding machines on the floor, an arcade cabinet will be added later.

### 私藏室追加描述

This is an intimate quiet secret archive. Discreet closed file drawers and books at the back, a small wooden desk with an open paper diary and warm light to the left, and a closed dark teal safe with a beautiful large brass combination wheel on the right. Keep the generous central floor clear.
