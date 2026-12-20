# Windows 桌面版

在 Windows 10 或 11 的 x64 环境下，使用 Node.js 24、npm 和项目已有的依赖。在仓库根目录执行 `npm run win:build`。

构建脚本使用系统提供的 .NET Framework 编译器。首次构建会下载 WebView2 SDK、微软运行时引导程序和 NSIS。游戏资源、SDK 和安装工具会在打包前校验。桌面构建使用独立的 `windows` 模式，不依赖开发服务器。

- `dist/SnookerPool-<版本>-win-x64-Setup.exe` 是交付文件，复制这一项即可分发。
- `dist/windows-x64` 存放编译后的程序和资源。安装和卸载文件清单均由当前构建的资源清单生成。
- `dist/tools` 缓存下载的工具。运行时引导程序在使用前会验证微软签名。
- `%LOCALAPPDATA%\SnookerPool\Profile` 存放玩家设置和本地进度，卸载时保留。

安装程序按当前用户安装。已安装 WebView2 时可以离线安装和单机游玩。联机对战需要单独的比赛服务器。手机球杆和电视投屏依赖配套服务，当前桌面包未内置这些服务。

### 可选的 Windows 签名

设置环境变量 SNOOKER_SIGN_SHA1 为当前用户个人证书库中的代码签名证书指纹，SIGNTOOL_PATH 为 Windows SDK 中 signtool.exe 的路径。可用 SNOOKER_TIMESTAMP_URL 指定 RFC 3161 时间戳服务。构建时先签游戏程序，再签安装包，使用 SHA-256。未指定指纹时构建无签名版本。请勿将私钥提交到仓库。
