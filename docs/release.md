# 发布 PawShift

在配置好的 Apple 芯片 Mac 上，从 PawShift 的 main 分支运行一条命令。将示例版本换成要发布的版本。

```sh
npm run release -- 1.0.37
```

可追加 `--notes /path/to/notes.md` 指定更新说明，默认由 GitHub 根据合并记录生成。保持电脑联网、钥匙串可用，直到输出 Verified。

## 触发和范围

- 合并到 main 后 GitHub Actions 自动测试并生成保留一天的临时包。
- 本机发布命令拉取 main，递增版本号，更新 README，创建并推送标签。用这个命令作为发布入口。单独推送标签会触发 CI 测试。
- 脚本在独立工作目录构建两个 Mac 版本，运行打包测试，签名、公证、附加票据，挂载检查架构和签名。GitHub 上的 Stage Windows installer 任务从同一标签、同一提交的成功构建中取得 Windows x64 安装包，直接上传到草稿并比较摘要。该任务检查安装程序格式和签名状态。官网同步时再从公开链接下载并独立核验全部文件。
- 脚本在草稿中核对三份安装包及 SHA256SUMS.txt 的大小和摘要，再公开 Release，推送版本提交到 main。
- 随后脚本在官网仓库的独立工作目录更新下载页、安装指南、JSON 清单和校验文件，推送 main，等待 Vercel 部署并从官网重新下载校验。试玩、作品页和介绍文案由编辑维护。

## 工作台更新

官网的 `/pawshift/release.json` 决定何时向用户提供更新。正式客户端启动时读取一次，此后每 15 分钟检查一次。只有用户点击工作台的下载图标后，客户端才复查官网清单和 GitHub 最新正式版，要求版本、架构、地址、字节数和 SHA-256 相符。回退清单会停止提供该更新，已安装的新版本不会降级。开发环境和测试配置不访问更新源。

Mac 必须沿用现有 Developer ID、应用标识、签名公证的 DMG 和单架构应用。客户端只读挂载并验证后，在原安装位置旁暂存新应用。退出后由 PawUpdate 原子交换两个应用，若系统拒绝启动则尝试换回旧版。Windows 需要保留按用户安装的 Inno Setup 和静默安装参数，PawUpdate.exe 在应用退出后启动安装器，再打开工作台。Windows 安装包仍未签名，两处摘要核对不能代替 Authenticode。

可在 Mac 和 Windows 的旧版上验证蓝色按钮、点击下载、设置保留和重启。1.1.9 及更早的客户端需要手动升级到首个支持该功能的版本。

## 一次性配置

使用已安装 Rosetta、Xcode 命令行工具、Node 24+、Python 3.10+、Git 和 GitHub CLI 的 Mac。使用 gh 登录并配置两个仓库的推送权限、Actions 读取及手动触发和 Release 发布权限。Developer ID Application 证书与 Apple 公证凭据保存在本机钥匙串。默认公证配置名为 PawShift，可用 PAWSHIFT_NOTARY_PROFILE 和 PAWSHIFT_SIGN_IDENTITY 指定配置名和签名身份。脚本按需在临时 Python 环境安装 dmgbuild 2.0.0。

官网仓库默认位于 `~/Downloads/p/xiaotongyu.com`，可通过 PAWSHIFT_SITE 或 `--site` 指定。Mac 安装包和发布回执默认保存到 `~/.codex/outputs/PawShift/<版本>/`，可用 PAWSHIFT_RELEASE_DIR 更换父目录。当前发布约定为 macOS 13+、Windows 10/11 x64、Mac 公证和 Windows 未签名。调整支持范围或签名方式时同步更新两个仓库的检查和安装说明。

## 恢复

解决失败原因后重新运行相同命令。保留本地版本提交和标签。脚本会复用已核验的 Mac 包、补齐草稿缺失的附件。若 Release 已公开，直接核验附件并继续同步网站。若一天后 Windows 临时包过期，在 Actions 重新运行该标签的 Desktop builds。远端 main 有并行提交时，合并并推送版本提交，保留标签对应的源码。已发布版本的功能变更使用新的版本号。

本地检查可运行 `python3 -B tests/release_test.py`。
