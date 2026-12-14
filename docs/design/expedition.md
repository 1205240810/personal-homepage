# 云上庭院

守望机甲俯身在最高处，双手支在石柱上。它胸前的拱门通往旧纸库，左右两座塔分别用黄铜星仪和红色烟囱标出航迹室与试作间。所有建筑采用同一正交俯角，旅人以实际移动距离推进步态。每个场景有不同的天空和光照，菜单、地图与行走标记继承全站黑白主题。

## 五个场景

| 场景     | 可见目标                               | 细节                     |
| -------- | -------------------------------------- | ------------------------ |
| 云上庭院 | 三座门楼与回廊                         | 装甲铭牌、机甲镜头与瀑布 |
| 航迹室   | 驾驶员档案、航行日志                   | 星仪、头盔和旧电台       |
| 旧纸库   | 全部文章、比赛记录册                   | 月窗、纸鹤与私藏室入口   |
| 试作间   | 项目工作台、工程笔记、电路解谜、游戏室 | 吊装齿轮和桌角的小机甲   |
| 私藏室   | 旧笔记、私人档案柜                     | 机械锁、铭牌和夜色庭院   |

内室前端的金色箭头通往上一层。私藏室沿用独立验证，地图没有直达入口。刷新私藏室会回到书柜旁。旧存档保留访问记录、发现与小游戏成绩，地形版本变更时人物回到所在场景的起点。

## 操作与无障碍

- 点地面行走，点门、菱形、标签或「步行」菜单里的目的地会走近后互动。屏幕边缘的箭头指向视野外的目标。走动时可改道或停止。
- 方向键和 WASD 控制移动，Shift 快走。空格、回车或 E 与附近物品互动。触屏可打开摇杆。
- 「收集回声」列出三个房间的提示。可以寻找微光，也可以点线索自动走到物件旁。每段回声会点亮目镜外的一道刻度。集齐后第一次回到庭院，三束流光在目镜处汇合，光圈打开。发现进度保存在当前浏览器。刷新时镜头保持点亮，不自动重播演出。点「机甲已苏醒」可主动重看。
- M 打开地图并直接换房间。地图中的「走到街机」会停在机台旁等待确认。「游戏室」可直接进入。Esc 关闭当前面板或停止自动行走。
- H 隐藏或恢复界面。偏好减少动态效果时关闭场景淡入淡出、灯光起伏和水流动画，保留行走必要的方向与步态反馈。

## 可复现资源

[模型脚本](../../scripts/courtyard)使用 Blender 的 Python 模块建立场景，再用 Cycles 离线渲染。浏览器加载固定视角的 2560 × 1440 WebP、320 × 180 缩略图和独立的[人物图集](explorer.md)。正交相机投影到 1600 × 900 的逻辑坐标。地图、障碍、台阶、光效和互动点都由同一模型导出。移动设备跟随人物平移镜头，不支持自由旋转视角。

在仓库根目录执行以下命令可重绘全部场景。日常构建直接复用已提交的资源，无需安装 Blender。

```sh
uv venv --python 3.11 /tmp/sky-bpy
uv pip install --python /tmp/sky-bpy/bin/python 'numpy<2' 'bpy==4.3.0' pillow
for scene in hub life undergraduate graduate vault; do
  SAMPLES=8 /tmp/sky-bpy/bin/python scripts/courtyard/render.py "$scene" 2560
done
npm run maps
node --experimental-strip-types scripts/validate-world.ts
node --experimental-strip-types scripts/check-world.ts
```

- `model.py` 包含庭院、相机、光照与通用构件。`guardian.py` 负责机甲，`rooms.py` 和 `archive.py` 负责内室。`sky.py` 合成天空、远山和雾。
- 调整站位时可用 `MAPS_ONLY=1` 跳过渲染。地形变化时一起刷新 `lib/world/courtyard`、`public/art/courtyard` 与 `public/maps`，并在 `lib/world/registry.ts` 更新布局版本。
- `lib/world/movement.ts` 处理行走、斜梯、门槛命中和镜头投影。人物脚步在台阶上采用连续坡面近似。`lib/world/atmosphere.ts` 处理归鸟、星轨、蒸汽、瀑布和镜头光环。

## 浏览器回归

按[浏览器验收说明](../GAMES-BROWSER.md)安装 Playwright CLI。本地站点启动后，将下列地址换成本机端口。测试覆盖五种窗口尺寸、黑白主题切换、隐藏界面、步行与换室、阅读、解谜、街机往返、收集回声和唤醒后刷新。截图保存在 `output/playwright/exploration/`。

```sh
mkdir -p output/playwright/exploration
"$PLAYWRIGHT_CLI" -s=exploration open http://127.0.0.1:3492/ --browser msedge
"$PLAYWRIGHT_CLI" -s=exploration run-code --filename scripts/browser/explore.js
"$PLAYWRIGHT_CLI" -s=exploration close
```
