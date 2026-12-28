<p align="center"><img src="assets/icon.png" width="96" alt="PawShift 四猫图标"></p>

<h1 align="center">PawShift</h1>

<p align="center">鼠标伙伴追着指针跑，打字猫陪你敲键盘。</p>

<p align="center">
  <a href="https://www.xiaotongyu.com/pawshift">试玩</a> ·
  <a href="#下载安装">下载</a> ·
  <a href="#鼠标伙伴">鼠标伙伴</a> ·
  <a href="#打字猫">打字猫</a> ·
  <a href="#构建与验证">构建</a>
</p>

<p align="center">
  <a href="#鼠标伙伴"><img src="docs/preview/cursor.gif" width="48%" alt="鼠标伙伴，橘猫追着指针跑，点击时挥爪，滚动时打滚"></a>
  <a href="#打字猫"><img src="docs/preview/cinder.gif" width="48%" alt="打字猫，黑墨团跟着敲键、推鼠标和点击"></a>
</p>

PawShift 是一款适用于 macOS 和 Windows 的桌面宠物应用。**鼠标伙伴**追着指针跑，闲下来会自己推球、喝水或打盹。**打字猫**坐在屏幕一角，伸爪去拍你按下的键。在 macOS 14 及以上版本，两位伙伴可以单独开启，也可以一起上班。

| 系统 | 鼠标伙伴 | 打字猫 |
| --- | --- | --- |
| macOS 14+ | 默认开启 | 默认关闭 |
| macOS 13 | 暂不支持 | 默认开启 |
| Windows x64 | 暂不支持 | 默认开启 |

默认设置只在首次安装时生效，升级会保留原来的选择。想先看看两种玩法，可以在[官网试玩](https://www.xiaotongyu.com/pawshift)顶部切换。网页只响应当前页面里的操作。

## 下载安装

| 设备 | 安装包 |
| --- | --- |
| Mac · Apple 芯片（M 系列） | [下载 arm64 DMG](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.11/PawShift-1.1.11-macOS-arm64.dmg) |
| Mac · Intel | [下载 x64 DMG](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.11/PawShift-1.1.11-macOS-x64.dmg) |
| Windows 10 / 11 · x64 | [下载安装程序](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.11/PawShift-1.1.11-Windows-x64-setup.exe) |

- **Mac**　先在苹果菜单的「关于本机」查看芯片类型。打开对应的 DMG，把 PawShift 拖进「应用程序」，再从那里启动。两个 Mac 安装包都已签名并通过 Apple 公证。升级前请先退出旧版。
- **Windows**　运行安装程序，按提示完成安装。Windows 安装程序未签名，请从[正式发布页](https://github.com/XiaoTongYuCode/PawShift/releases/latest)下载并核对同一版本的 `SHA256SUMS.txt`。

<details>
<summary>查看 Mac 安装示意图</summary>

<img src="docs/preview/install.png" width="486" alt="访达安装窗口，左侧为 PawShift，右侧为应用程序文件夹">

</details>

## 工作台

从 Mac 菜单栏或 Windows 通知区域的 PawShift 图标选择「打开工作台」。也可以双击桌上的打字猫。

在支持两种伙伴的 Mac 上，**顶部标签切换预览，右侧开关控制桌面显示**。例如，只想让橘猫跟着鼠标走，就在「鼠标伙伴」里选橘猫并打开开关，让「打字猫」保持关闭。切到「打字猫」试敲几下，橘猫依然会在桌面上陪你。

### 更新 PawShift

支持应用内更新的版本会在启动时和之后每 15 分钟检查一次[官网发布清单](https://www.xiaotongyu.com/pawshift/release.json)。有适合当前系统和芯片的新版本时，工作台左上角的 PawShift 右侧会出现蓝色下载按钮。只有点击后才会下载，蓝色圆环显示进度。校验通过后，PawShift 会保存设置、安装更新并自动重启，重新打开工作台。

离线时不弹窗。下载或校验失败后，点击同一按钮即可重试。请先将 Mac 版拖入「应用程序」，再启动使用。旧版没有更新按钮时，请从上方下载区手动升级一次。

## 鼠标伙伴

<img src="docs/preview/cursor-studio.png" width="840" alt="鼠标伙伴工作台，左边是橘猫、毛线球、水碗和饭碗，右边可以换外观、选玩具和设置避让">

在左边的玩耍区移动指针，试试突然转向或停下来。把指针移出去，伙伴就会自己活动。点玩耍区右上角的按钮收起侧栏。横向滚动底部的动作栏，点选任意一个动作就能预览，共有 **18 个动作**。

| 试试看 | 伙伴的反应 |
| --- | --- |
| 慢慢移动，再快速划到另一边 | 从走路变成跑步，追上停下来的指针 |
| 点鼠标左键、右键或中键 | 分别挥左爪、右爪或两只前爪 |
| 拖动球、滚动滚轮 | 推着球走，或蜷起身子打滚 |
| 沿同一方向小幅来回晃动两下 | **轻摇**，伙伴会蹭蹭转身 |
| 带伙伴在 2 秒内朝同一方向转满三圈（1080°） | **快摇**，伙伴会转圈摔倒 |
| 停下来等一会儿 | 坐下后再等 8 到 16 秒，随机选一种睡姿。睡醒还可能四处逛逛 |

### 选择伙伴，布置桌面

- **选一位伙伴**。横向滚动头像栏，在黑猫、橘猫、云朵、芝麻奶、金毛、暹罗猫、棕狗、巴哥和腊肠犬之间切换。点相机可以为每一只单独选斜侧、半身或正面头像。
- **给它一只球**。打开「桌面玩具」，给橘猫选毛线球，给金毛选网球。每只伙伴都会记住自己的玩具，还可以选弹力球和沙滩球。
- **摆上两个碗**。打开「吃饭与喝水」，在桌面上加水、添粮或清空碗。伙伴有时只会闻一闻，遇到空碗也可能撒娇。轻点空碗就能补满，长按约 0.35 秒再拖动可以换位置。预览里的碗和桌面上的碗各自独立。
- **看看它怎么睡**。在动作栏末尾可以依次试演蜷成一团、揣手睡、侧躺睡和翻肚睡。重新移动指针，伙伴会醒来跟上你。

如果桌面玩具开关是灰色的，或想在桌面上直接点击、拖动碗，请在「通用设置」开启「按键、滚轮和音量反馈」。

### 需要专心时

开启「自动避让」后，指针移到文本、链接或菜单上时，伙伴会收起，离开 3 秒后再出现。也可以在「按应用隐藏」中添加应用，切到这些应用时隐藏伙伴，切走后恢复。

### 用自己的 AI 设计伙伴

在「自定义宠物」旁点「复制」，把提示词粘贴到 Codex、Claude Code 等工具，再描述你想要的外观和玩具。

> 给我做一只叫豆包的金毛，奶油色的毛、焦糖色的垂耳、蓬松的尾巴，再配一只蓝白相间的弹力球。

能在本机运行命令的工具可以按提示直接导入。也可以拿到 JSON 文件后，点「外观」旁的「＋」手动导入。用导出按钮可保存当前外观。

鼠标伙伴使用 [`pawshift.cursor/1` 格式](ui/cursor-skins.js)。可以自定义耳朵、体型、尾巴、口鼻、花纹、配色和玩具，沿用内置骨骼和动作。打字猫的皮肤使用另一套格式。

<details>
<summary>查看「豆包」的 JSON 示例</summary>

把下面的内容保存为 `doubao.pawcursor.json`，在「鼠标伙伴 → 外观」中导入。省略的外观参数会沿用金毛模板。

```json
{
  "format": "pawshift.cursor/1",
  "name": "豆包",
  "base": "golden",
  "colors": { "fur": "#FADCA4", "ear": "#BE732F" },
  "avatar": "bust",
  "toy": "bounce",
  "toyColors": ["#3388DD", "#FFFFFF"]
}
```

</details>

## 打字猫

<img src="docs/preview/studio.png" width="840" alt="打字猫工作台，黑墨团在窗边拍键盘，右侧可以选猫、调整大小和键盘布局">

打开「打字猫」后，可以在左侧试演敲键、长按、推鼠标和摸头。敲键时，猫咪会伸出离按键最近的爪子。移动鼠标时，它的视线和前爪也会跟着动。[观看黑墨团的键鼠演示（MP4）](docs/preview/cinder.mp4?raw=true)

### 首次连接键鼠

**鼠标伙伴可以独立使用。** 要让打字猫响应其他应用中的键鼠操作，请打开「打字猫」，再点「连接键鼠」。

在 Mac 上，如果还没有「输入监控」权限，点「打开系统设置」，把 PawShift 拖进权限列表并打开开关。列表里已有 PawShift 时，直接打开即可。按 macOS 提示重新启动应用。也可以先关掉引导，稍后再点「连接键鼠」。

<details>
<summary>查看 Mac 输入监控引导</summary>

<img src="docs/preview/permission.png" width="272" alt="为打字猫开启输入监控的操作引导">

</details>

### 换班与桌面设置

右键菜单中的「打字猫换班」和「鼠标猫换班」可以分别选择角色。切换角色时，两项功能保持各自的开关状态。

选择另一只猫，两只猫会在键盘旁碰头交班。打开「随 AI 工具自动换班」，使用 Codex、Claude / Claude Code、Grok Bot 或 Antigravity 时会切换到对应的猫咪，离开后换回原来的猫。

<p align="center">
  <a href="docs/preview/handover.mp4?raw=true"><img src="docs/preview/handover.gif" width="560" alt="黄菠菜走到键盘旁，与黑墨团碰头，接替它坐下"></a><br>
  <a href="docs/preview/handover.mp4?raw=true">黑墨团与黄菠菜换班 · MP4</a>
</p>

- 拖动打字猫可以贴到桌面边缘，在 Mac 上还能放到程序坞两侧。拖动键盘右下角的斜箭头可调整大小（40%–140%）。开启「鼠标穿透」后，可从菜单栏或通知区域的图标菜单关闭。
- 在「打字猫」里选择美式或德式键盘布局，分别开关键帽字符、键名气泡和换班动画。在「键鼠与声音」里调整音色和音量。隐私模式会把敲击表现为轻拍。
- 点「打字伙伴」旁的齿轮管理猫咪。内置猫可从「被逐出」恢复。自定义猫移除后会永久删除，建议先导出备份。
- 在「通用设置」调整置顶、登录启动、语言和减少动态效果，也可以选择哪些应用全屏时收起桌宠。Mac 支持在所有桌面显示。

### 待机与摸头

空闲约 20 秒后，猫咪会随机用后脚挠耳，或抬起一条后腿坐着理毛。你一敲键或移动鼠标，它就会回到键盘前。轻点或抚过猫头，它会朝你碰到的那一侧蹭过来。

![从左到右依次演示后脚挠耳、坐姿理毛和贴手蹭头](docs/preview/actions.gif)

### 用照片或模板制作皮肤

在「打字猫」的「皮肤」区域点「制作皮肤」，选择一张双眼清晰的单猫正面照。程序会在本机提取被毛、花纹和胸毛配色。在支持的 Mac 上会自动定位双眼，提示标记时，依次点两只眼睛的中心。对照预览调整花色、体型后，点「保存到伙伴」。保存的是外观参数，原照片仅用于当次制作。

「换个模板」提供六种预设，覆盖虎斑、纯色、双色和重点色。单张正面照看不到的背部、尾巴和脚采用所选花色的标准画法。

### 自定义猫咪体型

在「打字猫 → 导出皮肤」里选一只猫作为模板，也可以按名字或猫种搜索后批量导出。单只保存为 `.pawshift.json` 文件，多只则逐个保存到所选文件夹，重名文件会自动编号。

修改 JSON 中的 `skin` 后，通过「导入皮肤」预览。每只猫使用独立的 `id`（以小写英文字母开头，可含小写字母、数字和连字符，最多 32 个字符），并用 `zh` 和 `en` 命名。不同 ID 可以同时出现在列表中，同一 ID 再次导入会更新那只猫。

| 字段 | 调整部位 | 取值 |
| --- | --- | --- |
| `build` | 整体骨架宽度与站距 | 0.85–1.15，1 为基准 |
| `headRoundness` | 正面及斜侧面的脸颊弧度 | 0.85–1.15，值越大越圆 |
| `rumpWidth` | 后胯两侧的软组织丰满度 | 0.85–1.15，值越大越丰满 |

后两项为可选字段，省略时取 1。完整字段、颜色格式及取值范围见 [皮肤 v1 JSON Schema](docs/pawshift-skin-v1.schema.json)。

PawShift 在本机处理键鼠事件。音效随安装包提供，详见[声音来源](docs/sounds.md)。

## 构建与验证

开发环境使用 Node.js 24 或更新版本。macOS 构建使用 Xcode Command Line Tools。Windows 构建需要 Go 和官方 Node.js。运行烟雾测试需要桌面会话。

```sh
npm ci
npm start
npm test
node tests/motion.cjs
npm run package
node tests/smoke.cjs --packaged
```

Windows 上运行 `npm run package -- win32 x64`，再用 Inno Setup 6 编译 `scripts/installer.iss`。构建脚本从 `package.json` 生成安装版本号。

GitHub Actions 在 macOS 和 Windows 上启动打包后的应用，检查换班、皮肤导入导出、缩放和设置恢复。Mac 还会运行 `node tests/first-launch.cjs`，用模拟权限检查首次引导。Actions 中的 Mac 构建采用本地签名，正式安装请使用 Releases。

安装 Chrome 和 FFmpeg 后，运行 `node scripts/readme-video.cjs` 重新生成键鼠和换班演示的 MP4 与 GIF。运行 `node scripts/preview.cjs` 生成待机与摸头动图。

macOS 14 及以上可运行 `bash scripts/test-companion.sh` 验证鼠标伙伴动作，再运行 `npm run package` 与 `node tests/native-playground.cjs` 测试工作台。运行 `node tests/native-switches.cjs` 可验证两个开关的四种组合、首次启动和重启恢复。

正式发布使用 `npm run release -- X.Y.Z`，详见[发布指南](docs/release.md)。

### 精简 macOS 安装包

Apple 芯片版只打包 arm64 运行框架，可同时减少下载和安装占用。构建 Intel 版时，将下面命令中的 `arm64` 换成 `x64`。脚本使用 LZMA 压缩磁盘映像，并保留 App 原有的签名和架构。

```sh
tools=$(mktemp -d)
python3 -m venv "$tools"
. "$tools/bin/activate"
python -m pip install dmgbuild==2.0.0
npm run package -- darwin arm64
sh scripts/dmg.sh dist/PawShift-darwin-arm64/PawShift.app dist/PawShift-arm64.dmg
```

对外分发时，先用 Developer ID 签名 App，再制作 DMG。对生成的 DMG 签名、提交 Apple 公证并附加公证票据后，挂载验证安装。

## 打字猫动作对照

参照版本为 Clack Clack 0.2.37。安装 Chrome、FFmpeg 后，可在仓库根目录运行 `npm run compare`，生成敲键、推鼠标、换班三组上下画面对照。终端输出本轮临时目录。上排是官方演示的采样帧，下排是 PawShift 实际渲染的帧。原版演示只保存在该次比较的系统临时目录。

需要查看全部 407 帧时，运行以下命令生成单文件离线对照页。它支持原速或慢速回放、逐帧定位、放大脸部和爪子、标出触键位置，以及播放由当前版本绘制的 Caps Lock 演示。

```sh
npm run compare -- --viewer ./review.html
```

可用 `--references <上次比较的临时目录>` 复用固定版本的三段 GIF，程序会先校验各文件的 SHA-256。传入 `--baseline <上轮的 samples.json>` 可以在表中显示两次结果。用相同输入回放对比版本。

[观察记录与验证范围](docs/behavior.md) · [参照项目](https://github.com/Chingyim/Clack-Clack)

## 致谢

打字猫的灵感来自[这条抖音视频](https://www.douyin.com/video/7710469087717885858)。鼠标伙伴的模型与动作参考 [Cat Cursor](https://cat-cursor-xi.vercel.app/)（[@bitan_builds](https://x.com/bitan_builds)）。感谢原作者分享。

## 开源许可

PawShift 的原创代码采用 [MIT 许可证](LICENSE)。你可以使用、修改和分发，也可以用于商业项目。分发代码或其实质性部分时，请保留版权声明和许可全文。其他素材的权利由各自权利人保留。
