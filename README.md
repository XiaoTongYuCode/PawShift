<p align="center"><img src="assets/icon.png" width="112" alt="PawShift 四猫图标"></p>

<h1 align="center">PawShift</h1>

<p align="center"><a href="https://github.com/XiaoTongYuCode/PawShift/releases/latest">下载最新版</a> · <a href="#待机与摸头">待机与摸头</a> · <a href="#工作台">工作台</a> · <a href="#构建与验证">本地构建</a> · <a href="LICENSE">MIT 许可</a></p>

<p align="center">
  <a href="docs/preview/cinder.mp4?raw=true"><img src="docs/preview/cinder.gif" width="640" alt="白色背景下，黑墨团跟着敲键、移动鼠标、点击和滚动"></a><br>
  <a href="docs/preview/cinder.mp4?raw=true">黑墨团的键鼠演示 · MP4</a>
</p>

PawShift 是一款适用于 macOS 和 Windows 的桌面猫咪应用。把猫咪放在屏幕一角，你打字时，它会伸出离按键最近的那只爪子。你移动鼠标时，它的视线和前爪也会跟着动。键帽、按键气泡和敲击声都可以单独调整。

PawShift 的灵感来自[这条抖音视频](https://www.douyin.com/video/7710469087717885858)。感谢原作者分享。

五只猫咪可以轮流陪你工作，也可以用照片制作自己的猫。选中下一位伙伴，两只猫会在键盘旁碰头交班。下面是黑墨团把位置让给黄菠菜的过程。

<p align="center">
  <a href="docs/preview/handover.mp4?raw=true"><img src="docs/preview/handover.gif" width="640" alt="黄菠菜走到键盘旁，与黑墨团碰头，接替它坐下"></a><br>
  <a href="docs/preview/handover.mp4?raw=true">黑墨团与黄菠菜换班 · MP4</a>
</p>

## 待机与摸头

空闲约 20 秒后，猫咪会随机用后脚挠耳，或抬起一条后腿坐着理毛。你一敲键或移动鼠标，它就会收起后腿，回到键盘前。轻点或抚过猫头，它会朝你碰到的那一侧蹭过来。

![从左到右依次演示后脚挠耳、坐姿理毛和贴手蹭头](docs/preview/actions.gif)

## 下载安装

| 设备 | 安装包 |
| --- | --- |
| Mac · Apple 芯片（M 系列） | [下载 arm64 DMG](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.9/PawShift-1.1.9-macOS-arm64.dmg) |
| Mac · Intel | [下载 x64 DMG](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.9/PawShift-1.1.9-macOS-x64.dmg) |
| Windows 10 / 11 · x64 | [下载安装程序](https://github.com/XiaoTongYuCode/PawShift/releases/download/v1.1.9/PawShift-1.1.9-Windows-x64-setup.exe) |

Mac 支持 macOS 13 及以上版本。在苹果菜单的「关于本机」里查看芯片类型。打开对应的 DMG，把左侧的 PawShift 拖进右侧「应用程序」，再从「应用程序」启动。升级前请先退出正在运行的 PawShift。

<img src="docs/preview/install.png" width="486" alt="访达安装窗口，左侧为四猫图标，右侧为应用程序文件夹">

macOS 14 及以上版本首次打开时，鼠标伙伴会自动跟着指针走，打字猫默认关闭。可从菜单栏打开工作台，分别开关两位伙伴。升级会保留原来的选择。macOS 13 和 Windows 仅支持打字猫，首次打开会显示打字猫。

### 首次连接键鼠

鼠标伙伴可以直接使用。要让打字猫响应键鼠，请在工作台开启打字猫，再点「连接键鼠」。如果 Mac 尚未授权「输入监控」，PawShift 会显示引导。点击「打开系统设置」，按箭头把四猫图标拖进权限列表并打开开关。列表中已有 PawShift 时，直接打开开关即可。按 macOS 提示重新打开应用。

<img src="docs/preview/permission.png" width="272" alt="首次启动的输入监控引导">

可以先关掉引导，在工作台试演动作。再次启动或升级时，引导会保持关闭。需要同步时，点击工作台右上角的「连接键鼠」。

Windows 用户运行安装程序，按提示完成安装。可以选择创建桌面快捷方式。

## 鼠标伙伴

在 macOS 14 及以上的打包版中，打开工作台，选择「鼠标伙伴」并打开右上角开关。打字猫和鼠标伙伴可分别开启。横向滚动左侧底部的动作栏，点选十八种动作，在右侧切换九种猫狗外观、大小和玩具。自动避让会在离开文本、链接或菜单五秒后恢复显示，也可以指定需要隐藏伙伴的应用。

- 在「自定义宠物」复制说明，交给自己的 AI 工具描述想要的外观和玩具。导入只接受受限的 JSON 数据，动作使用内置骨骼。
- 选中伙伴后，点「外观」右侧的相机切换斜侧、半身、正面头像。每个内置和导入的伙伴都能单独设置。皮肤文件的可选字段 `avatar` 对应 `head`、`bust`、`front`，省略时使用模板的取景。头像设置只影响选择栏。
- 小窗右上角的按钮可以收起或展开设置侧栏。轻点空碗补水、添粮，按住约 0.35 秒再拖动可以摆放碗。每次添粮都会随机混合不同颜色的颗粒。移出指针后，伙伴会自行散步、玩球、探访碗或休息。坐下后随机等 8 至 16 秒，再从蜷成一团、揣手睡、侧躺睡和翻肚睡中选一种。移动指针即可让它重新跟随。
- 打开「吃饭与喝水」可在桌面摆出两个碗，分别加水、添粮或清空。开启鼠标按键反馈时，桌面上的碗也能轻点补给、长按拖动。伙伴可能只闻一闻，碰到空碗还会撒娇。小窗中的演示使用独立的食物和水。
- 鼠标伙伴的预览与桌面使用相同的 Swift 动画代码，预览单独演示。macOS 13 和 Windows 版提供打字猫。

鼠标伙伴的模型与动作参考 [Cat Cursor](https://cat-cursor-xi.vercel.app/)（[@bitan_builds](https://x.com/bitan_builds)）。PawShift 的 MIT 许可适用于本项目原创部分，其他素材的权利由各自权利人保留。

## 工作台

![窗边工作台，左侧试演动作，右侧选择伙伴、调整大小和换班设置](docs/preview/studio.png)

双击桌宠打开工作台。界面支持简体中文和英文，默认跟随系统，也可以在通用设置中切换语言。

- 拖动猫咪可贴到桌面边缘，在 Mac 上还能放到程序坞两侧的底角。鼠标移到桌宠上，再拖动键盘右下角的斜箭头可调整大小（40%–140%）。双击猫咪打开工作台。右键猫咪，或使用菜单栏、通知区域的图标菜单，可以换班、暂停、隐藏桌宠或关闭鼠标穿透。
- 在「打字猫」选择皮肤，调整大小，或设置换班动画、减少动态效果和换班叫声。快速连续选猫时，当前交接先结束，最后一次选择接班。
- 「键鼠与声音」控制键帽字符、键名气泡、美式或德式布局、音色和音量。隐私模式把敲击表现为轻拍。暂停、隐藏或锁屏会停止输入监听。
- 在通用设置中选择全屏时收起桌宠的应用，或设置置顶、穿透和登录启动。macOS 支持在所有桌面显示。窗口位置会随显示器变化校正。
- 点击「我的猫咪」数量旁的齿轮，逐只驱逐伙伴。内置猫可从「被逐出」恢复。自定义猫会永久删除，建议先导出备份。工作台至少保留一只猫。
- 在「导出皮肤」中按名字或猫种搜索，可多选内置和自定义猫咪。单只保存为一个 `.pawshift.json` 文件，多只选择一个文件夹逐只保存，重名文件自动编号。可调整体型、耳簇、花纹、毛色和眼睛颜色，再通过「导入皮肤」添加到工作台。所有皮肤共用同一套待机、伸爪、行走和转身动作。

### 用照片或模板制作皮肤

打开「工作台 → 伙伴 → 制作皮肤」。选择一张双眼清晰的单猫正面照，程序会在本机从照片提取被毛、花纹和胸毛配色，沿用对应原画的眼睛与体型。在支持的 Mac 上会自动定位双眼。提示标记时，依次点两只眼睛的中心。可以对照照片和预览调整花色、体型，再点「保存到伙伴」。保存的是可导出的外观参数，原照片仅用于当次制作。

「换个模板」提供六种预设，覆盖虎斑、纯色、双色和重点色。每只猫共用键鼠、待机、眨眼和换班动作。单张正面照看不到的背部、尾巴和脚采用所选花色的标准画法。

### 自定义猫咪体型

在「工作台 → 伙伴」导出一只猫的皮肤作为模板。在 JSON 的 `skin` 中设置下列数值，再导入即可预览。每只猫使用独立的 `id`（以小写英文字母开头，可含小写字母、数字和连字符，最多 32 个字符），并用 `zh` 和 `en` 命名。不同 ID 可以同时出现在「伙伴」列表中，同一 ID 再次导入会更新那只猫。

| 字段 | 调整部位 | 取值 |
| --- | --- | --- |
| `build` | 整体骨架宽度与站距 | 0.85–1.15，1 为基准 |
| `headRoundness` | 正面及斜侧面的脸颊弧度 | 0.85–1.15，值越大越圆 |
| `rumpWidth` | 后胯两侧的软组织丰满度 | 0.85–1.15，值越大越丰满 |

后两项为可选字段，省略时取 1。完整字段、颜色格式及取值范围见 [皮肤 v1 JSON Schema](docs/pawshift-skin-v1.schema.json)。

应用在本机处理键鼠事件，仅保存外观、窗口和同步偏好。音效随安装包提供。[声音来源](docs/sounds.md)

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

macOS 14 及以上可运行 `bash scripts/test-companion.sh` 验证鼠标伙伴动作，再运行 `npm run package` 与 `node tests/native-playground.cjs` 测试工作台。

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

## 动作对照

参照版本为 Clack Clack 0.2.37。安装 Chrome、FFmpeg 后，可在仓库根目录运行 `npm run compare`，生成敲键、推鼠标、换班三组上下画面对照。终端输出本轮临时目录。上排是官方演示的采样帧，下排是 PawShift 实际渲染的帧。原版演示只保存在该次比较的系统临时目录。

需要查看全部 407 帧时，运行以下命令生成单文件离线对照页。它支持原速或慢速回放、逐帧定位、放大脸部和爪子、标出触键位置，以及播放由当前版本绘制的 Caps Lock 演示。

```sh
npm run compare -- --viewer ./review.html
```

可用 `--references <上次比较的临时目录>` 复用固定版本的三段 GIF，程序会先校验各文件的 SHA-256。传入 `--baseline <上轮的 samples.json>` 可以在表中显示两次结果。用相同输入回放对比版本。

[观察记录与验证范围](docs/behavior.md) · [参照项目](https://github.com/Chingyim/Clack-Clack)

## 开源许可

PawShift 的原创代码采用 [MIT 许可证](LICENSE)。你可以使用、修改和分发，也可以用于商业项目。分发代码或其实质性部分时，请保留版权声明和许可全文。
