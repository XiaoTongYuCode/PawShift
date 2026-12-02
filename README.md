# PawShift

一只坐在键盘前陪你工作的桌面猫。它会看向光标、用靠近键位的前爪敲键、握住鼠标，也会和下一只当班猫碰头交接。内置黑猫、暹罗猫、橘白虎斑和缅因猫。角色与动作由同一个参数化模型绘制。

![PawShift 的敲键、推鼠标与换班演示](docs/pawshift.gif)

## 安装

从 [Releases](https://github.com/XiaoTongYuCode/PawShift/releases) 获取安装包。macOS 13 及以上版本打开 DMG，将 PawShift 拖进「应用程序」。Windows 10/11 x64 运行安装程序，可在安装时选择创建桌面快捷方式。

第一次打开会进入工作台。「试敲键盘」和「试推鼠标」可以直接体验。在 Mac 上点「启用键鼠同步」，跟着小猫打开「输入监控」。引导卡片会贴在系统设置窗口旁边。按箭头方向，把猫咪图标拖进列表，再打开 PawShift 的开关。如果列表已有 PawShift，直接打开开关即可。点卡片上的「?」可以查看手动添加方法。授权后会自动连接。如果 macOS 提示重新打开应用，请按提示操作。以后可以从「工作台 → 键鼠 → 输入监控权限指南」再次打开引导。

## 使用

- 拖动猫咪调整位置。双击猫咪打开工作台。右键猫咪，或使用菜单栏、通知区域的猫头菜单，可以换班、暂停、隐藏桌宠或关闭鼠标穿透。
- 在「伙伴」选择皮肤，调整大小，或设置立即换班、减少动态效果和换班叫声。快速连续选猫时，当前交接先结束，最后一次选择接班。
- 「键鼠」控制键帽字符、键名气泡、美式或德式布局、音色和音量。隐私模式把敲击表现为轻拍。暂停、隐藏或锁屏会停止输入监听。
- 在「桌面」选择全屏时收起桌宠的应用，或设置置顶、穿透和登录启动。macOS 支持在所有桌面显示。窗口位置会随显示器变化校正。
- 导出皮肤会得到 JSON 模板。可调整体型、耳簇、花纹、毛色和眼睛颜色，再通过「导入皮肤」添加到工作台。所有皮肤共用同一套待机、伸爪、行走和转身动作。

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

Windows 安装程序由 Inno Setup 6 读取 `scripts/installer.iss` 构建。Mac 本地构建使用 ad-hoc 签名。GitHub Actions 会在两个平台启动已打包的应用，检查渲染、换班、皮肤导入导出和设置恢复；Windows 还会通过系统输入发送 F8、开启再关闭 Caps Lock，验证真实事件到桌宠的完整路径。

## 动作对照

参照版本为 Clack Clack 0.2.37。安装 Chrome、FFmpeg 后，可在仓库根目录运行 `npm run compare`，生成敲键、推鼠标、换班三组上下画面对照。终端输出本轮临时目录。上排是官方演示的采样帧，下排是 PawShift 实际渲染的帧。原版演示只保存在该次比较的系统临时目录。

需要查看全部 407 帧时，运行以下命令生成单文件离线对照页。它支持原速或慢速回放、逐帧定位、放大脸部和爪子、标出触键位置，以及播放由当前版本绘制的 Caps Lock 演示。

```sh
npm run compare -- --viewer ./review.html
```

可用 `--references <上次比较的临时目录>` 复用固定版本的三段 GIF，程序会先校验各文件的 SHA-256。传入 `--baseline <上轮的 samples.json>` 可以在表中显示两次结果。用相同输入回放对比版本。

[观察记录与验证范围](docs/behavior.md) · [参照项目](https://github.com/Chingyim/Clack-Clack)

