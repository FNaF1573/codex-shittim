# 什亭之匣 · Codex 主题

白天是阿罗娜和她的草莓牛奶，入夜后普拉娜在月光下写笔记。这个《蔚蓝档案》非官方同人主题把水上教室放进 Codex，人物留在右侧，中央留给对话和代码。

| 普拉娜 · 深色 | 阿罗娜 · 浅色 |
| --- | --- |
| [![夜色中的普拉娜与深色代码面板](docs/preview-dark.jpg)](docs/preview-dark.jpg) | [![晴空下的阿罗娜与浅色代码面板](docs/preview-light.jpg)](docs/preview-light.jpg) |

**想先试试？** [下载主题 ZIP](https://github.com/FNaF1573/codex-shittim/archive/refs/heads/main.zip)，解压后双击 [index.html](index.html)。在预览里单击看光环扩散，按住左键拖动看光迹。也可以切换明暗、保存壁纸或复制原生主题码。示例对话均为虚构，预览页不会更改客户端设置。

**已经装过旧版主题？** 用新版 [什亭之匣.cmd](什亭之匣.cmd) 按 **6**，即可添加点击特效，保留原有配色和壁纸。按 **7** 关闭，之后切换明暗也会记住这个选择。

![点击位置浮现光环，三角碎片向四周散开](docs/click-fx.gif)

## 在 Windows 上启用壁纸和点击特效

1. 确认已安装 Node.js 22 或更高版本，并已启动过 [Codex Prism 0.3.11](https://github.com/XiGuaOhh/codex-prism/tree/v0.3.11)。主题工具需要 Prism 首次运行时创建的配置，目前只支持在这个版本上应用主题。
2. 将含有 `什亭之匣.cmd` 的文件夹（从 GitHub 解压后通常叫 `codex-shittim-main`）放到正在使用的 `codex-prism` 文件夹旁。工具会在上一级目录查找 `codex-prism/package.json`，请检查文件夹名和目录层级。
3. 双击 [什亭之匣.cmd](什亭之匣.cmd)，按 **1** 跟随 Codex。希望与 Windows 同步时，在 Codex 的「设置 → 外观」中选择「系统」。首次应用默认开启点击特效。

| 按键 | 操作 | 在主题目录中运行的等效命令 |
| --- | --- | --- |
| 1 | 跟随 Codex，同步配色和壁纸 | `node prism/apply.mjs auto` |
| 2 | 固定浅色 · 阿罗娜 | `node prism/apply.mjs arona` |
| 3 | 固定深色 · 普拉娜 | `node prism/apply.mjs plana` |
| 4 | 恢复应用前的 Prism 外观并移除特效 | `node prism/apply.mjs restore` |
| 5 | 查看当前模式、壁纸、特效与备份位置 | `node prism/apply.mjs status` |
| 6 | 只启用或更新点击特效 | `node prism/apply.mjs fx-on` |
| 7 | 只关闭点击特效 | `node prism/apply.mjs fx-off` |

运行中的 Prism 会自动刷新。**只有选用这两张主题壁纸时，专属样式和点击特效才会生效。** 关闭壁纸或换成其他图片即可暂停。开启「减少动态效果」、在 Prism 中关闭或减少动效时也会暂停点击特效。特效只监听当前页面的指针事件，在本地绘制，不记录或上传操作轨迹。

- **图库显示普拉娜，界面却是阿罗娜？** 跟随模式以普拉娜为图库底图，浅色时由样式表换成阿罗娜，缩略图和状态命令可能仍显示普拉娜。
- **背景影响阅读？** 按 `Alt + Shift + P` 打开 Prism，在「壁纸 → 光学调节」中提高「对话蒙版」。
- **图库已满？** 新增壁纸至少需要一个空位，已有相同图片时可以复用。工具不会挤掉已有壁纸。

## 安装工具会修改什么

[应用脚本](prism/apply.mjs) 在同级 Prism 的 `src/runtime/theme-styles.css` 追加带标记的样式，启用特效时在 `src/runtime/runtime-entry.js` 追加带标记的脚本。它会把壁纸副本登记到本机 Prism 图库，调整配色、遮罩、底光和字符涟漪，保留字体、桌宠与其他非主题设置。

Prism 是第三方项目，运行时使用本地调试接口。主题包不安装或启动 Prism，不更改调试入口，也不修改官方 Codex 客户端文件。

首次应用会将原配置和样式表保存到 `%USERPROFILE%\.codex-prism\shittim-backup.json`。第一次启用特效时，原运行脚本会一并保存到这份备份。切换模式沿用同一份备份，请保留在本机。

**升级或移动 Prism 前建议按 4 还原。** 还原会移除主题标记段、恢复主题管理的设置，只清理工具新增且未被修改的图库副本。还原成功后会删除备份。若 Prism 正在使用替代本地界面的热更新，应用工具会停止，此时仍可使用下方的原生配色。

## 只用 Codex 原生配色

无需 Prism 或 Node.js。原生主题码包含配色、代码高亮和默认字体设置，不含壁纸、额外样式或点击特效。

1. 复制 [阿罗娜浅色码](themes/arona-light.txt) 或 [普拉娜深色码](themes/plana-dark.txt) 的完整一行。也可在本地预览页关闭「Prism 壁纸」，选择明暗后点击「复制原生主题码」。
2. 在 Windows 上按 `Ctrl + ,` 打开 [Codex 外观设置](https://developers.openai.com/codex/app/settings/)，先复制旧主题留存，再在对应明暗模式的主题行选择「导入主题」，粘贴并确认预览。
3. 要使用两套配色，可在「高级」中启用「分别设置浅色和深色模式」，分别导入后选择「系统」。如果先前使用了 Prism 版主题，请先按 **4** 还原，再在 Prism 的「外观」中开启「原生配色」。

| 原生主题 | 背景 | 文字 | 强调色 | 代码主题 | 正文对比度 |
| --- | --- | --- | --- | --- | --- |
| 阿罗娜 | `#EFF8FF` | `#213D5B` | `#006CA8` | GitHub | 10.38∶1 |
| 普拉娜 | `#101A32` | `#E6F1FF` | `#82DFFF` | Tokyo Night | 15.13∶1 |

对比度按纯色背景计算。壁纸、透明度、窗口比例及客户端版本会影响实际显示。

## 参考与许可

什亭之匣的主题代码、安装脚本和预览工具按 [GPL-3.0-only](LICENSE) 开源。本项目由社区独立制作，未获 OpenAI、《蔚蓝档案》官方或下列上游作者背书。

- 本主题适配 [XiGuaOhh 的 Codex Prism](https://github.com/XiGuaOhh/codex-prism)，其上游是 [RMvdesi 的 Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)（© 2026 RMvdesi 及其贡献者）。仓库保留了 Prism 的 [NOTICE](prism/NOTICE) 和 [第三方声明](prism/THIRD_PARTY_NOTICES.md)。
- **修改说明（2026-12-21）**　什亭之匣为 Codex Prism 0.3.11 新增明暗配色、壁纸切换和可选点击特效。[安装脚本](prism/apply.mjs) 在本机追加[主题样式](prism/shittim.css)与[特效脚本](ui/click-fx.js)。仓库不包含 Prism 客户端。
- 界面的斜边、藏青与天蓝配色和短黄线参考 [Tommhy0 的 BA 前端风格指南](https://github.com/Tommhy0/ba-frontend-style/blob/main/references/design-system.md)。
- 点击特效采用 [ba-frontend-style](https://github.com/Tommhy0/ba-frontend-style/blob/main/SKILL.md) 指定的 [CialloKing/ba-click-fx 1.3.9](https://github.com/CialloKing/ba-click-fx/tree/da861a75bccaf0d8bc6de51596a3e180c0983c98)，仅做[离线封装](tools/build-fx.mjs)和[宿主适配](src/click-host.js)。详见 [MIT 许可证](vendor/ba-click-fx/LICENSE) 和 [第三方声明](vendor/ba-click-fx/THIRD_PARTY_NOTICES.md)。
- [阿罗娜](wallpapers/arona.png) 和 [普拉娜](wallpapers/plana.png) 两张静态壁纸是用图像生成工具绘制的同人插画，[提示词](wallpapers/prompts.md) 随包提供。代码许可证不涵盖角色和插画。设定参考基沃托斯古书馆的[阿罗娜](https://kivo.wiki/data/character/104?mode=info)和[普拉娜](https://kivo.wiki/data/character/173?mode=info)，以及 [GameKee 双人主题设计记录](https://www.gamekee.com/ba/612121.html)。

## 从源码重建点击特效

下载的主题已包含 `ui/click-fx.js`。修改 `src/click-host.js` 后，可在项目根目录运行以下命令重建。构建脚本会校验上游文件的 SHA-256。

```sh
npm pack ba-click-fx@1.3.9 --ignore-scripts
tar -xf ba-click-fx-1.3.9.tgz package/dist/ba-click-fx.js
node tools/build-fx.mjs package/dist/ba-click-fx.js
```

## 本地验证

`node --test tests/*.test.mjs` 检查主题码、配色对比度、图库、特效开关和备份还原。安装 Edge、`playwright-core` 并准备好同级 Prism 源码后，运行 `node --test tests/*.browser.mjs` 检查离线预览与隔离渲染。可用环境变量 `SHITTIM_PREVIEWS` 指定截图目录。测试使用模拟内容，不连接已登录的 Codex 窗口。
