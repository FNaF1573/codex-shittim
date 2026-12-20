# 什亭之匣 · Codex 主题

白天是阿罗娜和她的草莓牛奶，入夜后普拉娜在月光下写笔记。这个《蔚蓝档案》非官方同人主题把水上教室放进 Codex，人物留在右侧，中央留给对话和代码。

**[观看 36 秒自定义演示](docs/shittim-studio.mp4)**　·　[下载 1080p 视频](https://github.com/FNaF1573/codex-shittim/raw/refs/heads/main/docs/shittim-studio.mp4)　·　[复制片尾方案码](docs/studio-preset.txt)

[![自定义面板演示，切换配色、调整毛玻璃和点击拖尾](docs/studio-preview.gif)](docs/shittim-studio.mp4)

从第 2 秒看四种配色与日夜切换，第 10 秒对比局部毛玻璃和壁纸模糊，第 17 秒调光环与碎片，第 26 秒调拖尾。视频使用离线预览、风景局部和示例对话，配乐与操作音仅在视频里播放。完整壁纸效果见下图。

| 普拉娜 · 深色 | 阿罗娜 · 浅色 |
| --- | --- |
| [![夜色中的普拉娜与深色代码面板](docs/preview-dark.jpg)](docs/preview-dark.jpg) | [![晴空下的阿罗娜与浅色代码面板](docs/preview-light.jpg)](docs/preview-light.jpg) |

**想先试试？** [下载主题 ZIP](https://github.com/FNaF1573/codex-shittim/archive/refs/heads/main.zip)，解压后双击 [index.html](index.html)。在预览里单击看光环扩散，按住左键拖出光尾。点「自定义」试配色和毛玻璃，也可以切换明暗、保存壁纸或复制原生主题码。示例对话均为虚构，预览页不会更改客户端设置。

**已经装过旧版主题？** 把新版主题文件夹放到 `codex-prism` 旁，在新版主题目录打开终端，依次运行下面两条命令。第一条更新样式，第二条启用或更新设置面板与光效。原位升级会保留现有壁纸和外观偏好。如果之前按 7 卸载了光效，想保持卸载状态，只运行第一条即可。

```sh
node prism/apply.mjs style
node prism/apply.mjs fx-on
```

## 在 Windows 上启用完整主题

1. 确认已安装 Node.js 22 或更高版本，并已启动过 [Codex Prism 0.3.11](https://github.com/XiGuaOhh/codex-prism/tree/v0.3.11)。主题工具需要 Prism 首次运行时创建的配置，目前只支持在这个版本上应用主题。
2. 将含有 `什亭之匣.cmd` 的文件夹（从 GitHub 解压后通常叫 `codex-shittim-main`）放到正在使用的 `codex-prism` 文件夹旁。工具会在上一级目录查找 `codex-prism/package.json`，请检查文件夹名和目录层级。
3. 双击 [什亭之匣.cmd](什亭之匣.cmd)，按 **1** 跟随 Codex。希望与 Windows 同步时，在 Codex 的「设置 → 外观」中选择「系统」。首次应用会同时安装设置面板和光效。

| 按键 | 操作 | 在主题目录中运行的等效命令 |
| --- | --- | --- |
| 1 | 跟随 Codex 的明暗设置切换壁纸 | `node prism/apply.mjs auto` |
| 2 | 固定浅色 · 阿罗娜 | `node prism/apply.mjs arona` |
| 3 | 固定深色 · 普拉娜 | `node prism/apply.mjs plana` |
| 4 | 还原 Prism 外观，移除设置面板和光效 | `node prism/apply.mjs restore` |
| 5 | 查看模式、壁纸、默认值、安装状态与备份位置 | `node prism/apply.mjs status` |
| 6 | 启用或更新设置面板和光效 | `node prism/apply.mjs fx-on` |
| 7 | 卸载设置面板和光效，保留主题样式和壁纸 | `node prism/apply.mjs fx-off` |
| 8 | 设置默认配色和局部毛玻璃 | `node prism/apply.mjs style [配色] [像素]` |

按 **7** 后再切换明暗模式，面板和光效仍保持卸载状态，按 **6** 即可装回。只想暂停光效时，关闭面板顶部的「光效总开关」即可。

**菜单 8** 修改的是默认值，面板中保存的个性化选择优先。命令行可选 `auto`、`blue`、`violet`、`mint` 或 `rose`，毛玻璃强度取 0–32 的整数。省略任一项会保留该项的当前值。例如 `node prism/apply.mjs style mint 12` 设为薄荷绿和 12 px 毛玻璃，`node prism/apply.mjs style 0` 只关闭毛玻璃。

## 自定义外观与光效

在 Codex 中按 **Alt + Shift + S**，或点 Prism Dock 侧栏的「什亭」。离线预览页点「自定义」即可打开同一面板。

[![普拉娜紫配色下的自定义面板，展示五种配色选项、毛玻璃与壁纸滑杆](docs/studio.jpg)](docs/studio.jpg)

用面板顶部的双箭头切换停靠方向，调整时可看到另一侧的壁纸和对话。点右上角的关闭按钮即可收起面板。

- **配色**　「自动」在浅色时用阿罗娜蓝，深色时用普拉娜紫。也可以固定阿罗娜蓝、普拉娜紫、薄荷绿或樱花粉。每套都有明暗两版，选色不会切换人物壁纸。
- **外观**　局部毛玻璃仅模糊面板背后的画面，范围 0–32 px，默认 16 px。滑杆还能单独调整壁纸模糊、面板和气泡的不透明度与阅读遮罩。
- **侧栏**　[三种布局](#左右侧栏)同时调整左侧导航和右侧摘要。侧栏的不透明度、毛玻璃、装饰强度和网格都可以单独调节。
- **点击**　开关单击光环与碎片，调整速度、数量和圆度。光色可跟随配色，也可用「自定义光色」挑选。
- **拖尾**　光尾可独立选择「关闭」「按住拖动」或「移动即亮」，还能调整时长、宽度和碎片间距。光色、大小和辉光与点击共用。在面板下方的试用区单击或划动即可看效果。

**轻量渲染默认开启**　点击和拖尾共用一张局部画布，动画结束后停止绘制。连续点击时保留最近六次光效，长距离拖动时会适当降低光效分辨率。想使用视频里的原版辉光和碎片纹理，在「点击」里关闭「轻量渲染（含拖尾）」。原版首次点击可能短暂停顿。渲染选择只保存在当前环境，导入方案不会改变它。

**把预览方案带到 Codex**　在预览面板里点「方案 → 复制方案」，再到 Codex 的「什亭 → 方案」粘贴并点「应用方案」。以 `shittim-v1:` 开头的方案码包含外观、侧栏和光效参数。旧方案也可以导入，未指定布局时默认使用「人物避让」。含新侧栏选项的方案需要新版面板。Codex 自带的外观设置请使用下方的[原生主题码](#只用-codex-原生配色)。

**复现视频效果**　复制[片尾方案码](docs/studio-preset.txt)的完整一行，按 **Alt + Shift + S**，在「方案」粘贴并应用。这个方案使用 30 px 毛玻璃、5 层光环、18 枚圆形碎片和 760 ms 拖尾。移动鼠标就会发光，喜欢安静一些可在「拖尾」切回「按住拖动」。应用会替换当前参数，想保留原方案可以先复制保存。

![原版渲染的点击光环和三角碎片](docs/click-fx.gif)

面板会把个性化参数自动保存到当前页面所属来源的 `localStorage` 中。离线预览与客户端分别保存，跨环境需手动导入导出。点「恢复默认」会清除当前环境的个性化选择，重新使用默认值。

### 左右侧栏

按 **Alt + Shift + S → 侧栏** 选择布局。离线预览可用对话标题右侧的图标开关摘要，点击分组标题单独折叠或展开。客户端保留 Codex 原有操作及分组展开状态。

[![侧栏设置页，包含三种布局和四项调节](docs/sidebars.jpg)](docs/sidebars.jpg)

| 布局 | 打开摘要时的表现 |
| --- | --- |
| 人物避让（默认） | 根据右栏宽度移动壁纸，关闭后复位。对话区过窄或壁纸设为「完整」时保留原构图。 |
| 整栏磨砂 | 保持原构图，左右两栏分别共用一层磨砂背景。适合经常在摘要和对话间切换。 |
| 清透折叠 | 减淡底色，默认关闭侧栏模糊，突出收起的分组。预览中会收起三组次要示例，客户端可按需要手动收起，运行中的任务仍可查看。 |

侧栏不透明度和毛玻璃默认跟随「外观」与布局预设。调整任一滑杆后，该值在三种布局间共用。点「恢复联动」仅清除这两项的自定义值。装饰强度控制斜线、分隔线和角标，网格单独调节。Prism 性能模式或系统减少透明度时会停用侧栏模糊。

动态避让依赖「什亭」面板脚本。关闭光效总开关仍可使用，卸载面板后仅保留静态侧栏样式。

## 壁纸与光效常见问题

运行中的 Prism 会自动刷新。**在客户端中，只有开启 Prism 壁纸并选用本主题的阿罗娜或普拉娜时，专属样式、面板和光效才会生效。** 关闭壁纸或换成其他图片即可暂停。开启「减少动态效果」、强制颜色模式，或在 Prism 中关闭或减少动效时，光效也会暂停。光效只监听当前页面的指针事件，在本地绘制，不记录或上传操作轨迹。

- **图库显示普拉娜，界面却是阿罗娜？** 跟随模式以普拉娜为图库底图，浅色时由样式表换成阿罗娜，缩略图和状态命令可能仍显示普拉娜。
- **背景影响阅读？** 在「什亭」面板里提高阅读遮罩或面板不透明度。卸载面板后也能按 `Alt + Shift + P` 打开 Prism，在「壁纸 → 光学调节」中提高「对话蒙版」。
- **图库已满？** 新增壁纸至少需要一个空位，已有相同图片时可以复用。工具不会挤掉已有壁纸。

## 安装工具会修改什么

[应用脚本](prism/apply.mjs) 在同级 Prism 的 `src/runtime/theme-styles.css` 追加带标记的样式，启用面板和光效时在 `src/runtime/runtime-entry.js` 追加带标记的脚本。它会把壁纸副本登记到本机 Prism 图库，调整配色、遮罩、底光和字符涟漪，保留字体、桌宠与其他非主题设置。

Prism 是第三方项目，运行时使用本地调试接口。主题包不安装或启动 Prism，不更改调试入口，也不修改官方 Codex 客户端文件。

首次应用会将原配置和样式表保存到 `%USERPROFILE%\.codex-prism\shittim-backup.json`。第一次启用面板和光效时，原运行脚本会一并保存到这份备份。切换模式沿用同一份备份，请保留在本机。

**升级或移动 Prism 前建议按 4 还原。** 还原会移除主题标记段、恢复主题管理的设置，只清理工具新增且未被修改的图库副本。还原成功后会删除备份。若 Prism 正在使用替代本地界面的热更新，应用工具会停止，此时仍可使用下方的原生配色。

## 只用 Codex 原生配色

无需 Prism 或 Node.js。四套配色各有明暗两版，共八个原生主题码。每个码包含配色、代码高亮和默认字体设置，不含壁纸、毛玻璃、设置面板或光效。浅色代码高亮采用 GitHub，深色采用 Tokyo Night。

1. 从下表打开所需配色，复制以 `codex-theme-v1:` 开头的完整一行。也可在离线预览页点「自定义」选色，切换到目标明暗模式后点击「复制原生主题码」。
2. 在 Windows 上按 `Ctrl + ,` 打开 [Codex 外观设置](https://developers.openai.com/codex/app/settings/)，先复制旧主题留存，再在对应明暗模式的主题行选择「导入主题」，粘贴并确认预览。
3. 要使用两套配色，可在「高级」中启用「分别设置浅色和深色模式」，分别导入后选择「系统」。如果先前使用了 Prism 版主题，请先按 **4** 还原，再在 Prism 的「外观」中开启「原生配色」。

| 原生主题码 | 背景 | 文字 | 强调色 | 正文对比度 |
| --- | --- | --- | --- | --- |
| [阿罗娜蓝 · 浅色](themes/arona-light.txt)（默认） | `#EFF8FF` | `#213D5B` | `#006CA8` | 10.38∶1 |
| [阿罗娜蓝 · 深色](themes/blue-dark.txt) | `#101A32` | `#E6F1FF` | `#82DFFF` | 15.13∶1 |
| [普拉娜紫 · 浅色](themes/violet-light.txt) | `#F6F3FF` | `#392D56` | `#6840B7` | 11.39∶1 |
| [普拉娜紫 · 深色](themes/plana-dark.txt)（默认） | `#19152E` | `#F2EDFF` | `#C6AEFF` | 15.43∶1 |
| [薄荷绿 · 浅色](themes/mint-light.txt) | `#ECFAF8` | `#153F46` | `#006B67` | 10.70∶1 |
| [薄荷绿 · 深色](themes/mint-dark.txt) | `#0D232D` | `#DEFAF5` | `#66E6D2` | 14.74∶1 |
| [樱花粉 · 浅色](themes/rose-light.txt) | `#FFF4F8` | `#532C47` | `#A42D64` | 10.75∶1 |
| [樱花粉 · 深色](themes/rose-dark.txt) | `#29182B` | `#FFEDF5` | `#FFA7CD` | 14.83∶1 |

对比度按纯色背景计算。壁纸、透明度、窗口比例及客户端版本会影响实际显示。

## 参考与许可

什亭之匣的主题代码、安装脚本和预览工具按 [GPL-3.0-only](LICENSE) 开源。本项目由社区独立制作，未获 OpenAI、《蔚蓝档案》官方或下列上游作者背书。

- 本主题适配 [XiGuaOhh 的 Codex Prism](https://github.com/XiGuaOhh/codex-prism)，其上游是 [RMvdesi 的 Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)（© 2026 RMvdesi 及其贡献者）。仓库保留了 Prism 的 [NOTICE](prism/NOTICE) 和 [第三方声明](prism/THIRD_PARTY_NOTICES.md)。
- **修改说明（2026-12-21）**　什亭之匣为 Codex Prism 0.3.11 新增明暗配色、壁纸切换和可选点击特效。[安装脚本](prism/apply.mjs) 在本机追加[主题样式](prism/shittim.css)与[特效脚本](ui/click-fx.js)。仓库不包含 Prism 客户端。
- 界面的斜边、藏青与天蓝配色和短黄线参考 [Tommhy0 的 BA 前端风格指南](https://github.com/Tommhy0/ba-frontend-style/blob/main/references/design-system.md)。
- 原版渲染采用 [ba-frontend-style](https://github.com/Tommhy0/ba-frontend-style/blob/main/SKILL.md) 指定的 [CialloKing/ba-click-fx 1.3.9](https://github.com/CialloKing/ba-click-fx/tree/da861a75bccaf0d8bc6de51596a3e180c0983c98)。[轻量渲染](src/light-effects.js) 参考其动效和参数，使用 Canvas 2D 局部绘制。两者共用[宿主适配](src/click-host.js)。详见 [MIT 许可证](vendor/ba-click-fx/LICENSE) 和 [第三方声明](vendor/ba-click-fx/THIRD_PARTY_NOTICES.md)。
- [阿罗娜](wallpapers/arona.png) 和 [普拉娜](wallpapers/plana.png) 两张静态壁纸是用图像生成工具绘制的同人插画，[提示词](wallpapers/prompts.md) 随包提供。代码许可证不涵盖角色和插画。设定参考基沃托斯古书馆的[阿罗娜](https://kivo.wiki/data/character/104?mode=info)和[普拉娜](https://kivo.wiki/data/character/173?mode=info)，以及 [GameKee 双人主题设计记录](https://www.gamekee.com/ba/612121.html)。

## 从源码重建

下载的主题已包含生成文件，直接使用时无需构建。修改源码后，在项目根目录使用 Node.js 22 或更高版本运行相应命令。

**原生主题码**　[配色表](prism/palettes.mjs) 由 Prism、预览页和原生主题共用。[主题构建脚本](tools/build-themes.mjs) 会生成 `themes/` 下的八个文本文件及离线预览用的 [ui/themes.js](ui/themes.js)。

```sh
node tools/build-themes.mjs
```

**设置面板和光效**　[光效构建脚本](tools/build-fx.mjs) 会校验上游文件的 SHA-256，将配色表、[面板逻辑](src/studio.js)、[面板样式](src/studio.css)、[壁纸避让](src/sidebars.js)、[轻量渲染](src/light-effects.js)、[宿主适配](src/click-host.js) 和上游引擎打包成 [ui/click-fx.js](ui/click-fx.js)。修改配色表后需要同时重建主题码和这个脚本。

```sh
npm pack ba-click-fx@1.3.9 --ignore-scripts
tar -xf ba-click-fx-1.3.9.tgz package/dist/ba-click-fx.js
node tools/build-fx.mjs package/dist/ba-click-fx.js
```

## 本地验证

`node --test tests/*.test.mjs` 检查主题码、配色对比度、图库、特效开关和备份还原。安装 Edge、`playwright-core` 并准备好同级 Prism 源码后，运行 `node --test tests/*.browser.mjs` 检查离线预览与隔离渲染。可用环境变量 `SHITTIM_PREVIEWS` 指定截图目录。测试使用模拟内容，不连接已登录的 Codex 窗口。
