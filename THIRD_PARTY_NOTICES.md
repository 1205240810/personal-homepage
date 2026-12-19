# 开源参考与许可

本项目参考以下开源项目的设计与组织方式，没有复制其场景图片、人物或第三方瓦片：

- [Phaser React TypeScript 官方模板](https://github.com/phaserjs/template-react-ts)，MIT：参考 React 生命周期与 Phaser 边界组织。
- [Bruno Simon Folio 2019](https://github.com/brunosimon/folio-2019)，MIT：参考可操控空间中的导航及环境反馈设计。
- [JSLegendDev 2D Portfolio](https://github.com/JSLegendDev/2d-portfolio-kaboom)，MIT：参考邻近物件提示、移动和阅读切换。

Phaser、React、TypeScript、KaTeX、Marked、sanitize-html、lucide-react 以及 Sites 模板依赖依各自分发包中的许可证使用。安装包保留 LICENSE；项目锁文件记录准确版本。Sites CLI 生成的 shadcn 组件保留在 components/ui 中。本项目原创场景资产不取自以上参考项目。

博客原文著作权归原作者，来源链接显示于各篇正文末尾。

## 机甲制造局

机甲装配与渲染使用 Three.js 0.180.0 及其 RoomEnvironment、RoundedBoxGeometry 和 BufferGeometryUtils 模块，遵循 MIT 许可。完整[许可文本](public/licenses/three.js.txt)随网站分发于 `/licenses/three.js.txt`。勘测机甲的外形、零件、标识和装配由本站代码生成。

## 影像作品

《world.execute(me);》相位版为非官方代码动画 MV。[原曲](https://www.youtube.com/watch?v=ESx_hy1n7HA)由 Mili 创作，作词为 momocashew，收录于 [Miracle Milk](https://projectmili.com/miracle-milk-cn)。音乐及录音归相关权利人所有。片中系统标志取自 [Simple Icons](https://simpleicons.org/)，地球海岸线基于 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 数据。

## 背景音乐

**Morning — Kevin MacLeod (incompetech.com)**，ISRC USUAN2300003，使用 [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)。

- [作者原曲与授权页](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN2300003)
- 音源来自作者提供的 MP3，原曲未剪辑，循环由播放器控制。
- 网站音乐菜单中同时保留作者、曲名、来源与许可证链接。

## 国际象棋规则库

国际象棋使用 [chess.js 1.4.0](https://github.com/jhlywa/chess.js/tree/v1.4.0) 处理规则与标准记谱，遵循 BSD-2-Clause。完整许可同时随网站分发于 `/licenses/chess.js.txt`。

```text
Copyright (c) 2025, Jeff Hlywa (jhlywa@gmail.com)
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.
```

### 背景音乐播放列表（lib/music/playlist.ts）

以下曲目均为 Kevin MacLeod（incompetech.com）作品，使用 [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)。除 Morning 外均转码为 96 kbps MP3，未剪辑。播放器内对当前曲目显示署名与授权链接。播放器位于机甲探索页（`/explore`），各曲的作者页面与许可于 2026-10-21 核对。

- **Morning** — Kevin MacLeod，ISRC USUAN2300003，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300003)
- **Evening** — Kevin MacLeod，ISRC USUAN2300002，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300002)
- **Dreamer** — Kevin MacLeod，ISRC USUAN1600043，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600043)
- **Fresh Air** — Kevin MacLeod，ISRC USUAN1500084，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500084)
- **Reawakening** — Kevin MacLeod，ISRC USUAN1400017，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400017)
- **Clear Air** — Kevin MacLeod，ISRC USUAN1100626，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100626)
- **Last Kiss Goodnight** — Kevin MacLeod，ISRC USUAN1100611，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100611)
- **Windswept** — Kevin MacLeod，ISRC USUAN1100757，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100757)
- **Danse Morialta** — Kevin MacLeod，ISRC USUAN1200026，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200026)
- **Promises to Keep** — Kevin MacLeod，ISRC USUAN1200004，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200004)
- **Gymnopedie No. 1** — Kevin MacLeod，ISRC USUAN1100787，[原曲与授权页](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100787)

## 键盘乐队

页面使用 SIL Open Font License 1.1 授权的字体。字体原文和版权声明随文件一起发布。

- Barlow Condensed ExtraBold · [bc-OFL.txt](public/art/band/bc-OFL.txt)
- IBM Plex Mono SemiBold · [ibm-OFL.txt](public/art/band/ibm-OFL.txt)
- Space Grotesk Bold · [sg-OFL.txt](public/art/band/sg-OFL.txt)
