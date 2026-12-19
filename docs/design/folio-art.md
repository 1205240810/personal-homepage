# 山脊上的相遇

旅人的黄风衣和机甲的琥珀色目镜在两种主题下保持原色。白色主题里，远处是一轮暖橙色落日。切到黑色主题，落日变成一颗带刻度环的蓝色星体。两种天空共用透明底主图，星体和飞鸟由 [CSS](../../components/home/arrival.css) 和 [SVG](../../components/home/mechanism.tsx) 分层绘制。

主图下方的箭头可以手动换画。点击当前画作会从这一幅打开画集，左右键或触屏横滑翻页。放大后，鼠标拖动、触屏平移或按方向键查看细节。Esc 关闭画集。

精选作品用相机、交换机和摇杆区分三个入口。电脑上三幅并排，手机上图片与说明左右排列。两种布局的整块图文都可点击。首页和游戏室的小太阳入口共用 [SunnyLink](../../components/games/sunny-link.tsx)。游戏搜索另有手绘的[灯塔与海浪](../../public/art/arcade/sunny.svg)矢量封面。

## 图像资源

首页主图与最初的三张封面用 ImageGen 根据文字生成。作品页的四张新封面用同样的工具，参照原有相机与交换机的工业插画风格生成。图片用 Sharp 编码为 WebP。下表列出仓库中的交付文件，页面通过 `srcset` 按实际显示尺寸和设备像素比选择，画集按需加载大图。

| 用途           | 小图                                                  | 大图                                                  |
| -------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| 山脊上的相遇   | [960 × 640](../../public/art/guardian-960.webp)       | [1536 × 1024](../../public/art/guardian.webp)         |
| 智能相册分析   | [480 × 320](../../public/art/folio/album-480.webp)    | [960 × 640](../../public/art/folio/album-960.webp)    |
| OSPF 网络实验  | [480 × 320](../../public/art/folio/lab-480.webp)      | [960 × 640](../../public/art/folio/lab-960.webp)      |
| 游戏室         | [480 × 320](../../public/art/folio/arcade-480.webp)   | [960 × 640](../../public/art/folio/arcade-960.webp)   |
| 校园配送调度   | [480 × 320](../../public/art/folio/delivery-480.webp) | [960 × 640](../../public/art/folio/delivery-960.webp) |
| 资产日均成本   | [480 × 320](../../public/art/folio/cost-480.webp)     | [960 × 640](../../public/art/folio/cost-960.webp)     |
| OSPF 网络仿真  | [480 × 320](../../public/art/folio/bridge-480.webp)   | [960 × 640](../../public/art/folio/bridge-960.webp)   |
| 内容创作工作流 | [480 × 320](../../public/art/folio/workflow-480.webp) | [960 × 640](../../public/art/folio/workflow-960.webp) |

工作台用 192 × 128 缩略图。[封面映射](../../lib/project-covers.ts)把封面和演示项目对应起来。作品页可以随时换回图解，保留路网、拓扑、成本曲线和相册样片。

首页影像栏按[片单](../../lib/studio/films.ts)收录顺序展示最后一部作品。在 `previewArt` 中指定 1120 像素宽的主图，首尾章节的 `still` 可指定 540 像素宽的小图。两者留空时使用片单原图。少于三个章节的作品沿用两栏布局，手机只加载主图。视频文件独立存放，进入首页时不会请求 MP4。

## 浏览器验收

按[浏览器验收说明](../GAMES-BROWSER.md)准备 Playwright CLI。把下方端口换成本地预览端口。示例使用 Playwright 自带的 WebKit，请先在测试目录安装对应的浏览器。脚本在独立会话中检查两种主题、画集、作品入口和游戏搜索。窄屏测试滚动到影像栏，根据网络请求确认没有下载隐藏的剧照。独立游戏仅核对链接地址，不连接正式游戏服。

```sh
mkdir -p output/playwright/folio
"$PLAYWRIGHT_CLI" -s=folio open http://127.0.0.1:3495/ --browser webkit
"$PLAYWRIGHT_CLI" -s=folio run-code --filename scripts/browser/folio.js
"$PLAYWRIGHT_CLI" -s=folio run-code --filename scripts/browser/edition.js
"$PLAYWRIGHT_CLI" -s=folio close
```

第二项检查覆盖全站搜索与断网重试、中文输入法、键盘选取、相册直达、演示图解与选项卡切换、文章目录定位与公式。还会检查生命游戏的挑战栏能否保持当前题目可见，以及五子棋复盘中的手数标签。复制按键使用模拟的剪贴板，分别测试允许和拒绝写入的情况。

## 首页原始提示词

### 山脊上的相遇

Use case: stylized-concept. Asset type: a SINGLE original transparent-background landscape illustration, aspect ratio 3:2. This is the hero artwork of a Chinese engineer and game maker's white or charcoal portfolio, displayed alone on the right of a bold modern Chinese headline. No website, no typography, no mockup, just the cutout artwork. The intended feel is the breathtaking cover illustration of a beautifully art-directed, quietly optimistic Japanese science fiction graphic novel.

Primary subject: An enormous, serene, ivory mountain-service mech kneels down and leans toward one tiny solitary traveler in a bright saffron yellow hooded field coat and dark backpack. At left bottom the little traveler stands on a low irregular rocky outcrop, back mostly to us, looking up into the giant's glowing amber monocular eye. The giant on the right inclines its head toward the traveler as if listening to their secret. Their gazes meet over a HANDSOME POCKET OF NEGATIVE SPACE at center-left. The traveler should be clearly silhouetted and about one SIXTH the height of the image. Clear emotional connection and extreme difference in scale.

Design the gentle giant as an iconic and somewhat mysterious industrial machine. NO human face. A compact, handsome broad helmet with a simple recessed horizontal midnight-black optical visor, containing ONE bright circular orange optical lens in dark recessed glass, hooded with an ivory brow. Small slender offset communications aerials. Massive sculpted shoulders with small orange rescue stripe details, articulated steel joints and a powerfully foreshortened armored forearm resting on the ground. Deep charcoal understructure. Few confident interlocking shapes. Thin panel seams, mechanical bearings, selective weather marks near the joints. A small wedge of wind-swept ochre mountain grass and broken basalt stones at their feet. Subtle cool petrol-blue shadows. No spiky robot clichés, no weaponry.

Composition: a dynamic triangular silhouette, strong diagonal from the little traveler at lower LEFT to the giant's head at upper RIGHT, three-quarter left facing, low horizon. The helmet and one shoulder are dominant; the kneeling lower body and forearm disappear naturally into the outcrop at the bottom. Make it one freestanding illustration with a controlled tapering irregular edge along the low rocks at the bottom. All visible rocks and the whole illustration must be surrounded on all sides by transparent space, no cropping at canvas borders, margin 4%. Use most of the image. NO sun or disc or sky behind them; I will place a vermilion circle behind the transparent illustration in CSS. No background at all. Make the gap between traveler and head actually transparent.

Finish: stunning contemporary hand-drawn Japanese art-book illustration, confident precise variable dark ink contours, expressive, sophisticated painted cel shading, rich dark navy ink masses, sunlit parchment-white enamel with warm pale edges, a few brilliant orange and yellow accents. Restrained detail, intricate yet crystal clear read at 500px. Evocative warm sunlight from high left. NOT a photograph, NOT 3D toy render, no glossy plastic, no airbrush effect, no exaggerated battle scene. No visual clutter, no people beyond the tiny hiker, no floating parts, NO letters, text, signage, symbols, labels, logo, sticker outline, vignette, borders or watermarks. Genuine transparent alpha background around the illustration.

### 精选作品的共同提示词

以下三幅封面各自使用这段共同提示词加上对应的单幅描述。

Use case: stylized-concept. Asset type: one single standalone, edge-to-edge, horizontal editorial illustration to be used as a project cover (website), 3:2 landscape with safe margins for cropping to 1.7:1. Create just the illustration, no app shell or text. It is part of a suite of handsomely art-directed technical illustrations for an independent maker.

Art direction: meticulously hand-inked 1980s Japanese industrial product catalog illustration, appealing slightly retro-futuristic engineering. Delicate crisp variable line weight in dark blue-black ink, rich soft cel shading, matte tactile painted metal and subtle worn-in corners, subtle print grain, clean large graphic planes, limited palette with creamy enamel, dark ink and one bright vermilion accent. Understated, elegant, decisive. Readable even as a small thumbnail, yet full of beautifully observed, intentional little details when enlarged. A close three-quarter view from above, one very strong diagonal, direct sun from upper left, a beautifully shaped hard cast shadow running out of frame to the lower right. Set on an absolutely plain matte colored tabletop that fills the entire picture. NO horizon, no other furniture, no pattern, no frame or border. No letters, typography, symbols, brand marks, words, numbers, or watermark anywhere, including on the object. No speech bubbles, no avatar, no people or hands, no neon light. Not photorealism, not a 3D render, not an icon, no busy clutter.

### 智能相册分析

Cover 1, personal photo album. HERO: A gorgeous, iconic, unbranded silver and black compact 35mm rangefinder camera with a large black concentric glass lens and a little amber glint of reflected sunlight in its lens, seen from above and in front, viewfinder on the upper right, handsome knurled metal dials. A SHORT vermilion woven wrist strap loops out to the right. The camera is lying diagonally on the right side of two casually overlapping white-bordered photographic prints splayed out toward the lower left. The top print shows a distant sunlit mountain range and lake, the one beneath hints at a vermilion Japanese paper umbrella. Show the entire camera BIG, coming towards the viewer. Together, the objects fill ~81% of the canvas WIDTH, touching one another to form one unique group, some empty margin around them. No other props. Background: a flat, elegant, mid-value dusty sea-glass teal / muted jade tabletop, slightly faded by sunlight. Golden sunlight and deep petrol shadows. The result should look like a frame from a hand-painted Japanese summer travel animation and harmonize with a work of beautifully drawn Japanese mecha art.

### OSPF 网络实验

Cover 2, a hands-on local network engineering lab. HERO: two compact, cream white and navy industrial network switches stacked at an offset angle on each other, built like vintage computer gear. Each has a row of square black Ethernet ports on its front, a few tiny green and amber LED lights and ventilation slots on top. A single thick bright orange U-shaped Ethernet patch cable coming out of the front of one router and plugging into the other unit, solid clear plastic plug ends, connecting them. A second blue lead trails to the right out of frame. Cool steel and dark grilles, lots of little functional details but no logos, absolutely no letters nor numbers. The equipment is BIG, diagonal, grounded, lying on a flat matte muted rich cornflower-blue / periwinkle tabletop, a few fine white drafting marks or circuit diagram lines near edges. It fills ~75% of the canvas WIDTH. Leave breathing space around the top and bottom of the stack. Clearly recognizable bright connected orange cable in foreground. Interesting dark blue angular shadows. Should look like a moment in a beautifully drawn Japanese mecha film.

### 游戏室

Cover 3, the games room. HERO: an iconic retro tabletop arcade joystick controller. One elegant large cream enamel rectangular base with rounded corners and a dark navy lower half. A gleaming lacquer vermilion red ball-top arcade joystick, with a short straight chrome stem and black ridged rubber boot on the LEFT; on the RIGHT a cluster of four large deliciously chunky round pushbuttons, two navy and two vermilion, in a slight arc. A tiny pair of secondary white capsule buttons. A single dark cloth-wrapped cord winds from the rear left to disappear off the top left edge of frame. A few thin black side vents. A strong diagonal half-side view from above, camera close enough to cut the cable, but keep the entire beautiful joystick visible. Dramatic dynamic angle with the front edge of the box slanting down to the right. The object fills ~72% of the WIDTH, center the controller with plenty of margin above the top of the ball and below the box. No other elements. Background is a single uninterrupted, matte, warmly sunlit mellow marigold yellow tabletop. Deep burnt orange angular shadows. Should look like a moment from a beautiful hand-painted Japanese animated feature.
