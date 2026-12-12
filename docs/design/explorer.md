# 黄斗篷旅人

旅人与庭院共用正交俯角。尖顶风帽、斗篷和背包来自 `scripts/render-explorer.mjs` 的三维模型。脚踝沿着支撑和摆动两段轨迹运动，膝盖随脚踝位置弯曲。上楼时前脚抬高，下楼时前脚降低。台阶按连续斜面近似，脚底不会逐级吸附到每块踏板。

## 重绘

在项目根目录使用支持 TypeScript 类型擦除的 Node 和 `sharp`。常规依赖安装会包含 `sharp`，如果跳过了可选依赖，需要先补装。只修改造型时可以先检查样张。

```sh
node --experimental-strip-types scripts/render-explorer.mjs --sample
node --experimental-strip-types scripts/render-explorer.mjs
node --experimental-strip-types scripts/check-world-movement.ts
```

第一条命令将样张写入 `output/playwright/pilot/sample.png`。第二条命令重绘并覆盖 `public/art/explorer/hiker-*.webp`。将改动后的图集与源码一起提交。正式站和日常构建直接读取图集。

## 调整动作

- `lib/world/jointed-player.ts` 定义八个方向、脚底锚点、步幅、动作帧编号和两脚的轨迹。离线模型与运行时脚底阴影使用同一份采样。改变这些参数后要重新绘图。
- `lib/world/movement.ts` 把屏幕位移换算为地面距离。每帧根据实际走过的长度推进步态，遇墙停下时收步。转向带有小幅容差，避免摇杆轻微晃动时反复换向。
- `lib/world/player.ts` 负责加载四张透明图集，每张包含两个方向。每个方向有站姿、28 帧步行、24 帧跑步、16 帧起步和收步过渡、20 帧楼梯动作。
- `lib/world/engine.ts` 负责键盘、摇杆和点击寻路。键盘的斜向沿建筑轴线移动，摇杆沿屏幕指向移动。人物高度用场景的 `playerScale` 调节，速度随比例变化。

重绘后检查八向轮廓、转身时的背包、两脚着地的阴影，并在实际场景里走一段斜梯。若调整建筑相机俯角，同时更新 `GROUND_DEPTH` 并重绘图集。
